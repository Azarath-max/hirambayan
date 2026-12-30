import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { clampTrust, LOW_TRUST_THRESHOLD } from "../trust.js";
import { pushToUser } from "../push.js";
import { simpleRateLimit } from "../middleware/rateLimit.js";
import { env } from "../env.js";

export const bookingsRouter = Router();

const HANDOFF_METHODS = ["MEETUP", "PICKUP", "DELIVERY"] as const;
type HandoffMethod = (typeof HANDOFF_METHODS)[number];
const DELIVERY_PLANS = ["BORROWER_COURIER", "OWNER_DELIVERY", "MEET_HALFWAY"] as const;
type DeliveryPlan = (typeof DELIVERY_PLANS)[number];

const createBookingSchema = z.object({
  toolId: z.string().min(1),
  startDate: z.string().datetime(),
  borrowDays: z.number().int().min(1).max(30),
  intendedUse: z.string().min(3).max(300),
  handoffMethod: z.enum(HANDOFF_METHODS).default("MEETUP"),
  deliveryPlan: z.enum(DELIVERY_PLANS).optional(),
  handoffNote: z.string().trim().max(200).optional(),
  note: z.string().max(500).optional(),
  agreementAccepted: z.literal(true),
  agreementVersion: z.string().min(1).max(20).default("v1"),
  language: z.enum(["taglish", "tagalog", "bisaya", "ilocano", "english"]).optional(),
}).superRefine((data, ctx) => {
  if (data.handoffMethod !== "DELIVERY") return;
  if ((data.handoffNote?.trim().length ?? 0) < 3) {
    ctx.addIssue({
      code: "custom",
      path: ["handoffNote"],
      message: "handoffNote is required for DELIVERY (min 3 characters)",
    });
  }
  if (!data.deliveryPlan) {
    ctx.addIssue({
      code: "custom",
      path: ["deliveryPlan"],
      message: "deliveryPlan is required for DELIVERY",
    });
  }
});

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

type AgreementLang = "taglish" | "tagalog" | "bisaya" | "ilocano" | "english";
function buildAgreementSnapshot(input: {
  borrowerName: string;
  ownerName: string;
  toolTitle: string;
  borrowDays: number;
  startDate: Date;
  returnDueAt: Date;
  intendedUse: string;
  handoffMethod?: HandoffMethod;
  deliveryPlan?: DeliveryPlan;
  handoffNote?: string;
  agreementVersion: string;
  language?: AgreementLang;
}): string {
  const start = input.startDate.toISOString().slice(0, 10);
  const due = input.returnDueAt.toISOString().slice(0, 10);
  const lang = input.language ?? "taglish";
  const labels = {
    taglish: { accepted: "Date accepted", borrower: "Borrower", owner: "Owner/Lender", item: "Item", use: "Intended use", handoff: "Handoff method", deliveryPlan: "Delivery plan", handoffNote: "Handoff note", period: "Borrow period", days: "day(s)", start: "Start date", due: "Return due date", terms: "Terms" },
    tagalog: { accepted: "Petsa ng pag-sang-ayon", borrower: "Borrower", owner: "Owner", item: "Item", use: "Para saan", handoff: "Paraan ng pag-abot", deliveryPlan: "Delivery plan", handoffNote: "Handoff note", period: "Tagal ng hiram", days: "araw", start: "Start date", due: "Due date ng pagbabalik", terms: "Mga Tuntunin" },
    bisaya: { accepted: "Petsa sa pagsugot", borrower: "Borrower", owner: "Owner", item: "Item", use: "Para asa", handoff: "Paagi sa pag-abot", deliveryPlan: "Delivery plan", handoffNote: "Handoff note", period: "Kadugayon sa hulam", days: "ka adlaw", start: "Start date", due: "Due date sa pagbalik", terms: "Mga Termino" },
    ilocano: { accepted: "Petsa ti panag-uyon", borrower: "Agbulbulod", owner: "Owner", item: "Item", use: "Para sadin", handoff: "Paagi ti pag-abot", deliveryPlan: "Delivery plan", handoffNote: "Handoff note", period: "Kaatiddog ti bulod", days: "aldaw", start: "Start date", due: "Due date ti panagsubli", terms: "Dagiti Termino" },
    english: { accepted: "Date accepted", borrower: "Borrower", owner: "Owner/Lender", item: "Item", use: "Intended use", handoff: "Handoff method", deliveryPlan: "Delivery plan", handoffNote: "Handoff note", period: "Borrow period", days: "day(s)", start: "Start date", due: "Return due date", terms: "Terms" },
  }[lang];
  const handoffLabels: Record<AgreementLang, Record<HandoffMethod, string>> = {
    taglish: { MEETUP: "Magkita sa ligtas na public place", PICKUP: "Kunin sa lugar ng owner", DELIVERY: "Delivery — nakasaad sa plano at note" },
    tagalog: { MEETUP: "Magkita sa ligtas at public na lugar", PICKUP: "Kunin sa lugar ng owner", DELIVERY: "Delivery — nakalagay sa plan at note" },
    bisaya: { MEETUP: "Magkita sa luwas ug public nga lugar", PICKUP: "Kuhaon sa lugar sa owner", DELIVERY: "Delivery — nakabutang sa plan ug note" },
    ilocano: { MEETUP: "Agkikita iti natalged a publiko a lugar", PICKUP: "Alaen iti lugar ti owner", DELIVERY: "Delivery — nakasurat iti plan ken note" },
    english: { MEETUP: "Meet up in a safe public place", PICKUP: "Pick up at the owner's place", DELIVERY: "Delivery — as stated in plan and note" },
  };
  const deliveryPlanLabels: Record<AgreementLang, Record<DeliveryPlan, string>> = {
    taglish: {
      BORROWER_COURIER: "Borrower mag-book ng courier at magbabayad",
      OWNER_DELIVERY: "Owner ang mag-aayos ng delivery; magkasundo sa fee",
      MEET_HALFWAY: "Meet halfway; sagot ng borrower ang pamasahe",
    },
    tagalog: {
      BORROWER_COURIER: "Borrower ang mag-book ng courier at siya ang magbabayad",
      OWNER_DELIVERY: "Owner ang mag-aayos ng delivery; mag-usap sa fee",
      MEET_HALFWAY: "Magkita sa gitna; sagot ng borrower ang pamasahe",
    },
    bisaya: {
      BORROWER_COURIER: "Borrower ang mag-book og courier ug siya ang mobayad",
      OWNER_DELIVERY: "Owner ang mo-arrange sa delivery; magsabot sa fee",
      MEET_HALFWAY: "Magkita sa tunga; ang borrower ang mobayad sa plete",
    },
    ilocano: {
      BORROWER_COURIER: "Ti agbulod ti ag-book ti courier ken agbayad",
      OWNER_DELIVERY: "Ti owner ti mangasikaso ti delivery; agkasundua ti fee",
      MEET_HALFWAY: "Agkikita iti tengnga; ti agbulod ti agbayad ti plete",
    },
    english: {
      BORROWER_COURIER: "Borrower books courier and pays",
      OWNER_DELIVERY: "Owner arranges delivery; fee agreed in advance",
      MEET_HALFWAY: "Meet halfway; borrower covers fare",
    },
  };
  const handoffMethod: HandoffMethod = input.handoffMethod ?? "MEETUP";
  const deliveryPlan = input.deliveryPlan;
  const handoffNote = input.handoffNote?.trim();
  const terms = {
    taglish: [
      "1. Gagamitin lang ng borrower ang item para sa tamang dahilan at iingatan ito nang maayos.",
      "2. Ibabalik ng borrower ang item sa o bago ang due date, pareho pa rin ang kondisyon (normal wear OK).",
      "3. Responsable ang borrower kung mawala, masira, o ma-misuse ang item habang nasa kanya.",
      "4. Ang late return o paglabag sa rules ay puwedeng magbawas ng trust score at magdulot ng account restrictions sa HiramBayan.",
      "5. Kinukumpirma ng dalawang panig na tama ang details at mag-uusap nang maayos para sa pickup/return.",
      "6. Kapag hindi naibalik o overdue ang item, puwedeng may legal na hakbang ang user.",
    ],
    tagalog: [
      "1. Gagamitin lang ng nanghiram ang item para sa nakalagay na dahilan at iingatan ito nang maayos.",
      "2. Ibabalik ng nanghiram ang item sa o bago ang due date, pareho pa rin ang kondisyon (normal na gamit OK).",
      "3. Responsable ang nanghiram kung mawala, masira, o ma-misuse ang item habang nasa kanya.",
      "4. Ang late na pagbalik o paglabag sa rules ay puwedeng magbawas ng trust score at magdulot ng account restrictions sa HiramBayan.",
      "5. Kinukumpirma ng dalawang panig na tama ang mga detalye at mag-uusap nang maayos para sa pickup/pagbabalik.",
      "6. Kapag hindi naibalik o overdue ang item, puwedeng may legal na hakbang ang user.",
    ],
    bisaya: [
      "1. Gamiton lang sa nanghulam ang item para sa giingon nga rason ug atimanon kini og tarong.",
      "2. Ibalik sa nanghulam ang item sa o sa dili pa ang due date, pareho gihapon ang kondisyon (normal nga gamit OK).",
      "3. Responsable ang nanghulam kung mawala, maguba, o ma-misuse ang item samtang naa kaniya.",
      "4. Ang ulahi nga pagbalik o paglabag sa rules puwedeng makapakuha sa trust score ug makadala og account restrictions sa HiramBayan.",
      "5. Gikumpirma sa duha ka bahin nga tama ang mga detalye ug mag-istorya og tarong para sa pickup/pagbalik.",
      "6. Kung dili mabalik o overdue ang item, puwedeng naay legal nga lakang ang user.",
    ],
    ilocano: [
      "1. Ti agbulbulod ket gamiten na laeng ti item para iti nakasurat a rason ken salakniban a naimbag.",
      "2. Isublí ti agbulbulod ti item iti o sakbay ti due date, pareho a kondision (normal a paggamit OK).",
      "3. Responsable ti agbulbulod no mapukaw, madadael, wenno ma-misuse ti item bayat nga adda kenkuana.",
      "4. Ti late a panagsubli wenno panaglabag kadagiti rules ket mabalin a mangbawas ti trust score ken makagapu ti account restrictions iti HiramBayan.",
      "5. Kumpirmado ti dua a panig a tama dagiti detalye ken agkasundua a naimbag para iti pickup/panagsubli.",
      "6. No saan a naisubli wenno overdue ti item, mabalin a maipasango ti user kadagiti legal a bagay.",
    ],
    english: [
      "1. Borrower will use the item only for the stated intended use and will take reasonable care of it.",
      "2. Borrower will return the item on or before the return due date in the same condition, normal wear excepted.",
      "3. Borrower is responsible for loss, damage, or misuse caused during the borrowing period.",
      "4. Late return or rule violation may result in trust-score deductions and account restrictions on HiramBayan.",
      "5. Both parties confirm the details above are accurate and agree to communicate in good faith about pickup/return.",
      "6. If the item is not returned or is overdue, the user may be subjected to legal matters.",
    ],
  }[lang];
  return [
    `HIRAMBAYAN BORROWING AGREEMENT (${input.agreementVersion})`,
    `${labels.accepted}: ${new Date().toISOString()}`,
    "",
    `${labels.borrower}: ${input.borrowerName}`,
    `${labels.owner}: ${input.ownerName}`,
    `${labels.item}: ${input.toolTitle}`,
    `${labels.use}: ${input.intendedUse}`,
    `${labels.handoff}: ${handoffLabels[lang][handoffMethod]}`,
    ...(handoffMethod === "DELIVERY" && deliveryPlan ? [`${labels.deliveryPlan}: ${deliveryPlanLabels[lang][deliveryPlan]}`] : []),
    ...(handoffNote ? [`${labels.handoffNote}: ${handoffNote}`] : []),
    `${labels.period}: ${input.borrowDays} ${labels.days}`,
    `${labels.start}: ${start}`,
    `${labels.due}: ${due}`,
    "",
    `${labels.terms}:`,
    ...terms,
  ].join("\n");
}

bookingsRouter.post("/", requireAuth, async (req, res) => {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }

  const { toolId, startDate, borrowDays, intendedUse, handoffMethod, deliveryPlan, handoffNote, note, agreementAccepted, agreementVersion, language } = parsed.data;
  const cleanDeliveryPlan = handoffMethod === "DELIVERY" ? deliveryPlan : undefined;
  const cleanHandoffNote = handoffNote?.trim() || undefined;
  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid startDate" } });
  }

  const tool = await prisma.tool.findUnique({ where: { id: toolId }, include: { owner: { select: { id: true, name: true, deviceHash: true } } } });
  if (!tool || !tool.isActive) {
    return res.status(404).json({ error: { code: "NOT_FOUND", message: "Tool not found" } });
  }
  if (tool.listingType === "GIVE") {
    return res.status(400).json({ error: { code: "NOT_BORROWABLE", message: "This item is free to grab, not for borrowing" } });
  }
  if (tool.ownerId === req.auth!.userId) {
    return res.status(400).json({ error: { code: "INVALID_REQUEST", message: "You cannot borrow your own tool" } });
  }

  const borrower = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { name: true, trustScore: true, deviceHash: true } });
  if (!borrower) {
    return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "User not found" } });
  }

  // Accounts used on the same device cannot borrow from each other (blocks trust/review farming between alt accounts).
  if (borrower.deviceHash && tool.owner.deviceHash && borrower.deviceHash === tool.owner.deviceHash) {
    return res.status(403).json({ error: { code: "SAME_DEVICE", message: "You cannot borrow an item listed by an account on the same device." } });
  }

  // Low-trust borrowers may only have one active borrow at a time.
  const ACTIVE_BOOKING_STATUSES = ["PENDING", "APPROVED", "IN_TRANSIT", "PICKED_UP", "RETURNING", "OVERDUE"];
  if (borrower.trustScore < LOW_TRUST_THRESHOLD) {
    const activeCount = await prisma.booking.count({
      where: { borrowerId: req.auth!.userId, status: { in: ACTIVE_BOOKING_STATUSES } },
    });
    if (activeCount >= 1) {
      return res.status(409).json({
        error: {
          code: "LOW_TRUST_ACTIVE_BOOKING",
          message: "Low trust score accounts can only have one active borrow at a time. Return your current item before borrowing again.",
        },
      });
    }
  }

  const returnDueAt = addDays(start, borrowDays);
  const agreementSnapshot = buildAgreementSnapshot({
    borrowerName: borrower.name,
    ownerName: tool.owner.name,
    toolTitle: tool.title,
    borrowDays,
    startDate: start,
    returnDueAt,
    intendedUse,
    handoffMethod,
    deliveryPlan: cleanDeliveryPlan,
    handoffNote: cleanHandoffNote,
    agreementVersion,
    language,
  });

  // Serialize bookings per tool (Postgres advisory lock) so concurrent requests cannot double-book.
  const isPostgres = env.DATABASE_URL.startsWith("postgres");
  const booking = await prisma.$transaction(async (tx) => {
    if (isPostgres) {
      // pg_advisory_xact_lock returns void, which Prisma cannot deserialize; project a supported integer instead.
      await tx.$queryRaw`SELECT 1 AS locked FROM (SELECT pg_advisory_xact_lock(hashtext(${toolId}))) AS lock`;
    }
    const conflict = await tx.booking.findFirst({
      where: {
        toolId,
        status: { in: ["APPROVED", "IN_TRANSIT", "PICKED_UP", "RETURNING"] },
        startDate: { lt: returnDueAt },
        returnDueAt: { gt: start },
      },
      select: { id: true },
    });
    if (conflict) return null;
    return tx.booking.create({
      data: {
        toolId,
        borrowerId: req.auth!.userId,
        startDate: start,
        returnDueAt,
        borrowDays,
        intendedUse,
        handoffMethod,
        deliveryPlan: cleanDeliveryPlan,
        handoffNote: cleanHandoffNote,
        note,
        agreementAccepted,
        agreementAcceptedAt: new Date(),
        agreementVersion,
        agreementSnapshot,
      },
      include: { tool: { select: { id: true, title: true, ownerId: true } } },
    });
  });

  if (!booking) {
    return res.status(409).json({ error: { code: "BOOKING_CONFLICT", message: "Tool is not available for the selected dates" } });
  }

  void pushToUser(tool.owner.id, "New borrow request", `${borrower.name} requested to borrow ${tool.title}.`, { bookingId: booking.id }).catch(() => {});
  return res.status(201).json({ booking, agreement: { version: agreementVersion, accepted: true, snapshot: agreementSnapshot } });
});

bookingsRouter.get("/mine", requireAuth, async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { borrowerId: req.auth!.userId },
    include: {
      tool: {
        select: {
          id: true,
          title: true,
          category: true,
          ownerId: true,
          owner: { select: { id: true, name: true, area: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json({ bookings });
});

bookingsRouter.get("/incoming", requireAuth, async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { tool: { ownerId: req.auth!.userId } },
    include: {
      tool: { select: { id: true, title: true, category: true } },
      borrower: { select: { id: true, name: true, trustScore: true, area: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const borrowerIds = [...new Set(bookings.map((b) => b.borrowerId))];
  const resolvedReports = borrowerIds.length
    ? await prisma.report.groupBy({ by: ["targetUserId"], where: { targetUserId: { in: borrowerIds }, status: "RESOLVED" }, _count: { _all: true } })
    : [];
  const reportMap = new Map(resolvedReports.map((r) => [r.targetUserId, r._count._all]));
  const enriched = bookings.map((b) => ({ ...b, borrower: { ...b.borrower, provenReports: reportMap.get(b.borrowerId) ?? 0 } }));
  return res.json({ bookings: enriched });
});

const statusSchema = z.object({ status: z.enum(["APPROVED", "DECLINED", "PICKED_UP", "IN_TRANSIT", "RETURNING", "CANCELLED"]) });

bookingsRouter.patch("/:id/status", requireAuth, async (req, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }
  const bookingId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { tool: true } });
  if (!booking) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Booking not found" } });

  const next = parsed.data.status;
  const isOwner = booking.tool.ownerId === req.auth!.userId;
  const isBorrower = booking.borrowerId === req.auth!.userId;
  const isCourierDelivery = booking.handoffMethod === "DELIVERY" && ["BORROWER_COURIER", "OWNER_DELIVERY"].includes(booking.deliveryPlan ?? "");

  const allowed =
    (next === "APPROVED" && isOwner && booking.status === "PENDING") ||
    (next === "DECLINED" && isOwner && booking.status === "PENDING") ||
    (next === "IN_TRANSIT" && isOwner && booking.status === "APPROVED" && isCourierDelivery) ||
    (next === "PICKED_UP" && isBorrower && ((isCourierDelivery && booking.status === "IN_TRANSIT") || (!isCourierDelivery && booking.status === "APPROVED"))) ||
    (next === "PICKED_UP" && isOwner && booking.status === "APPROVED" && !isCourierDelivery) ||
    (next === "RETURNING" && isBorrower && ["PICKED_UP", "OVERDUE"].includes(booking.status)) ||
    (next === "CANCELLED" && (isBorrower || isOwner) && ["PENDING", "APPROVED"].includes(booking.status));

  if (!allowed) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Status change not allowed" } });
  }

  const isPostgres = env.DATABASE_URL.startsWith("postgres");
  const result = await prisma.$transaction(async (tx) => {
    if (isPostgres) {
      // pg_advisory_xact_lock returns void, which Prisma cannot deserialize; project a supported integer instead.
      await tx.$queryRaw`SELECT 1 AS locked FROM (SELECT pg_advisory_xact_lock(hashtext(${booking.toolId}))) AS lock`;
    }
    if (next === "APPROVED") {
      const conflict = await tx.booking.findFirst({
        where: {
          toolId: booking.toolId,
          id: { not: bookingId },
          status: { in: ["APPROVED", "IN_TRANSIT", "PICKED_UP", "RETURNING"] },
          startDate: { lt: booking.returnDueAt },
          returnDueAt: { gt: booking.startDate },
        },
        select: { id: true },
      });
      if (conflict) return null;
    }
    return tx.booking.update({ where: { id: bookingId }, data: { status: next } });
  });
  if (!result) {
    return res.status(409).json({ error: { code: "BOOKING_CONFLICT", message: "Another booking for this tool already overlaps these dates." } });
  }

  const toolTitle = booking.tool.title;
  if (next === "APPROVED") {
    void pushToUser(booking.borrowerId, "Borrow request approved", `Your request for ${toolTitle} was approved. Open My Bookings for the handoff steps.`, { bookingId }).catch(() => {});
  } else if (next === "DECLINED") {
    void pushToUser(booking.borrowerId, "Borrow request declined", `Your request for ${toolTitle} was declined.`, { bookingId }).catch(() => {});
  } else if (next === "IN_TRANSIT") {
    void pushToUser(booking.borrowerId, "Item on the way", `The item for ${toolTitle} has been handed over for delivery. Confirm receipt when it arrives.`, { bookingId }).catch(() => {});
  } else if (next === "PICKED_UP") {
    const confirmedByBorrower = req.auth!.userId === booking.borrowerId;
    const notify = confirmedByBorrower ? booking.tool.ownerId : booking.borrowerId;
    const title = confirmedByBorrower ? "Item received confirmed" : "Item handed over";
    const message = confirmedByBorrower
      ? `Borrower confirmed receipt of ${toolTitle}.`
      : `The item ${toolTitle} was marked as handed over.`;
    void pushToUser(notify, title, message, { bookingId }).catch(() => {});
  } else if (next === "RETURNING") {
    void pushToUser(booking.tool.ownerId, "Return on the way", `The borrower marked ${toolTitle} as sent/handed over for return. Confirm return once received.`, { bookingId }).catch(() => {});
  } else if (next === "CANCELLED") {
    const notify = booking.borrowerId === req.auth!.userId ? booking.tool.ownerId : booking.borrowerId;
    void pushToUser(notify, "Booking cancelled", `A booking for ${toolTitle} was cancelled.`, { bookingId }).catch(() => {});
  }
  return res.json({ booking: result });
});

bookingsRouter.get("/:id/agreement", requireAuth, async (req, res) => {
  const bookingId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { tool: { select: { ownerId: true, title: true } }, borrower: { select: { id: true, name: true } } },
  });
  if (!booking) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Booking not found" } });
  if (booking.borrowerId !== req.auth!.userId && booking.tool.ownerId !== req.auth!.userId) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Not allowed" } });
  }
  return res.json({
    agreement: {
      version: booking.agreementVersion,
      accepted: booking.agreementAccepted,
      acceptedAt: booking.agreementAcceptedAt,
      snapshot: booking.agreementSnapshot,
    },
  });
});

const returnSchema = z.object({
  returnedAt: z.string().datetime().optional(),
});

bookingsRouter.patch("/:id/return", requireAuth, async (req, res) => {
  const parsed = returnSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }

  const bookingId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { tool: true, borrower: true },
  });
  if (!booking) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Booking not found" } });

  // Only the tool owner (or admin later) can confirm return.
  if (booking.tool.ownerId !== req.auth!.userId) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only the tool owner can confirm return" } });
  }
  if (!["PICKED_UP", "OVERDUE", "RETURNING"].includes(booking.status)) {
    return res.status(400).json({ error: { code: "INVALID_STATUS", message: "Booking cannot be marked returned in its current status" } });
  }

  const returnedAt = parsed.data.returnedAt ? new Date(parsed.data.returnedAt) : new Date();
  const isLate = returnedAt.getTime() > booking.returnDueAt.getTime();
  const lateDays = isLate
    ? Math.ceil((returnedAt.getTime() - booking.returnDueAt.getTime()) / (1000 * 60 * 60 * 24))
    : 0;
  // Rule: -5 trust points per late day (minimum 5 when late), capped at 50.
  const trustPenalty = isLate ? Math.min(50, Math.max(5, lateDays * 5)) : 0;

  const result = await prisma.$transaction(async (tx) => {
    const borrowerBefore = await tx.user.findUnique({ where: { id: booking.borrowerId }, select: { trustScore: true } });
    const beforeScore = borrowerBefore?.trustScore ?? 100;
    let trustDelta = 0;

    if (trustPenalty > 0) {
      const nextScore = clampTrust(beforeScore, -trustPenalty);
      trustDelta = nextScore - beforeScore;
      await tx.user.update({ where: { id: booking.borrowerId }, data: { trustScore: nextScore } });
    } else if (beforeScore < 100) {
      // On-time return bonus is capped: once per borrower/owner pair and at most once per 7 days.
      const priorPairBonus = await tx.booking.count({
        where: {
          id: { not: booking.id },
          borrowerId: booking.borrowerId,
          tool: { ownerId: booking.tool.ownerId },
          status: "RETURNED",
          trustDelta: { gt: 0 },
        },
      });
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const recentBonus = await tx.booking.aggregate({
        where: { borrowerId: booking.borrowerId, trustDelta: { gt: 0 }, returnedAt: { gte: weekAgo } },
        _sum: { trustDelta: true },
      });
      if (priorPairBonus === 0 && (recentBonus._sum.trustDelta ?? 0) < 10) {
        const nextScore = clampTrust(beforeScore, 10);
        trustDelta = nextScore - beforeScore;
        await tx.user.update({ where: { id: booking.borrowerId }, data: { trustScore: nextScore } });
      }
    }

    const updatedBooking = await tx.booking.update({
      where: { id: booking.id },
      data: {
        status: "RETURNED",
        returnedAt,
        violationType: isLate ? "LATE_RETURN" : null,
        trustPenalty,
        trustDelta,
      },
    });

    const borrower = await tx.user.findUnique({
      where: { id: booking.borrowerId },
      select: { id: true, name: true, trustScore: true },
    });

    return { updatedBooking, borrower };
  });

  void pushToUser(booking.borrowerId, "Return confirmed", `${booking.tool.title} was marked as returned.`, { bookingId }).catch(() => {});
  return res.json({
    booking: result.updatedBooking,
    borrower: result.borrower,
    violation: isLate
      ? {
          type: "LATE_RETURN",
          lateDays,
          trustPenalty: result.updatedBooking.trustPenalty,
          borrowerTrustScore: result.borrower?.trustScore ?? null,
          message: `Late return: ${lateDays} day(s) late. -${trustPenalty} trust score.`,
        }
      : null,
  });
});

const messageSchema = z.object({
  body: z.string().trim().min(1, "Message is required").max(1000, "Message is too long"),
});

async function loadBookingThread(bookingId: string, userId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      borrowerId: true,
      tool: { select: { title: true, ownerId: true, owner: { select: { id: true, name: true, area: true } } } },
      borrower: { select: { id: true, name: true, area: true } },
    },
  });
  if (!booking) return { error: "NOT_FOUND" as const };
  const isBorrower = booking.borrowerId === userId;
  const isOwner = booking.tool.ownerId === userId;
  if (!isBorrower && !isOwner) return { error: "FORBIDDEN" as const };
  return {
    booking,
    me: isBorrower ? booking.borrower : booking.tool.owner,
    other: isBorrower ? booking.tool.owner : booking.borrower,
  };
}

bookingsRouter.get("/messages/threads", requireAuth, async (req, res) => {
  const userId = req.auth!.userId;
  const bookings = await prisma.booking.findMany({
    where: { OR: [{ borrowerId: userId }, { tool: { ownerId: userId } }] },
    select: {
      id: true,
      status: true,
      borrowerId: true,
      createdAt: true,
      tool: { select: { title: true, ownerId: true, owner: { select: { id: true, name: true, area: true } } } },
      borrower: { select: { id: true, name: true, area: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  if (bookings.length === 0) return res.json({ threads: [], unreadTotal: 0 });

  const bookingIds = bookings.map((b) => b.id);
  const messages = await prisma.message.findMany({
    where: {
      bookingId: { in: bookingIds },
      OR: [{ senderId: userId }, { receiverId: userId }],
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, bookingId: true, senderId: true, receiverId: true, body: true, createdAt: true, readAt: true },
  });

  const byBooking = new Map<string, { last?: (typeof messages)[number]; unreadCount: number }>();
  for (const m of messages) {
    if (!m.bookingId) continue;
    const entry = byBooking.get(m.bookingId) ?? { unreadCount: 0 };
    if (!entry.last) entry.last = m;
    if (m.receiverId === userId && !m.readAt) entry.unreadCount += 1;
    byBooking.set(m.bookingId, entry);
  }

  const threads = bookings
    .filter((b) => byBooking.has(b.id) || !["CANCELLED", "DECLINED"].includes(b.status))
    .map((b) => {
      const entry = byBooking.get(b.id);
      const isBorrower = b.borrowerId === userId;
      const other = isBorrower ? b.tool.owner : b.borrower;
      const last = entry?.last;
      return {
        bookingId: b.id,
        status: b.status,
        toolTitle: b.tool.title,
        role: isBorrower ? "borrower" : "owner",
        other: { id: other.id, name: other.name, area: other.area },
        lastMessage: last
          ? {
              id: last.id,
              body: last.body,
              createdAt: last.createdAt,
              senderId: last.senderId,
              mine: last.senderId === userId,
            }
          : null,
        unreadCount: entry?.unreadCount ?? 0,
        sortAt: last?.createdAt ?? b.createdAt,
      };
    })
    .sort((a, b) => b.sortAt.getTime() - a.sortAt.getTime())
    .map(({ sortAt: _sortAt, ...thread }) => thread);

  const unreadTotal = threads.reduce((sum, t) => sum + t.unreadCount, 0);
  return res.json({ threads, unreadTotal });
});

bookingsRouter.get("/:id/messages", requireAuth, async (req, res) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const thread = await loadBookingThread(id, req.auth!.userId);
  if ("error" in thread) {
    if (thread.error === "NOT_FOUND") return res.status(404).json({ error: { code: "NOT_FOUND", message: "Booking not found" } });
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "You can only message bookings you are part of" } });
  }

  const messages = await prisma.message.findMany({
    where: {
      bookingId: id,
      OR: [
        { senderId: req.auth!.userId, receiverId: thread.other.id },
        { senderId: thread.other.id, receiverId: req.auth!.userId },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: 200,
  });
  await prisma.message.updateMany({
    where: { bookingId: id, receiverId: req.auth!.userId, readAt: null },
    data: { readAt: new Date() },
  });
  return res.json({ messages, other: thread.other, me: { id: thread.me.id, name: thread.me.name } });
});

bookingsRouter.post("/:id/messages", requireAuth, simpleRateLimit({ windowMs: 60 * 1000, max: 60, keyPrefix: "booking-messages" }), async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Message is required (1-1000 characters).", details: parsed.error.flatten() } });
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const thread = await loadBookingThread(id, req.auth!.userId);
  if ("error" in thread) {
    if (thread.error === "NOT_FOUND") return res.status(404).json({ error: { code: "NOT_FOUND", message: "Booking not found" } });
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "You can only message bookings you are part of" } });
  }

  const message = await prisma.message.create({
    data: { bookingId: id, senderId: req.auth!.userId, receiverId: thread.other.id, body: parsed.data.body },
  });
  void pushToUser(
    thread.other.id,
    `New message · ${thread.booking.tool.title}`,
    `${thread.me.name}: ${parsed.data.body.slice(0, 120)}`,
    { bookingId: id, url: `/messages-thread?bookingId=${encodeURIComponent(id)}` },
  ).catch(() => {});
  return res.status(201).json({ message });
});
