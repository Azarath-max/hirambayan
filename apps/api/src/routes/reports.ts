import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { simpleRateLimit } from "../middleware/rateLimit.js";
import { isAllowedMediaUrl } from "../files.js";
import { clampTrust } from "../trust.js";
import { pushToUser } from "../push.js";

export const reportsRouter = Router();

reportsRouter.use(simpleRateLimit({ windowMs: 10 * 60 * 1000, max: 40, keyPrefix: "reports" }));

const ALLOWED_REASONS = [
  "ITEM_RETURNED_BROKEN",
  "NO_RETURN",
  "DAMAGED_ITEM",
  "MISUSE",
  "OTHER",
] as const;

const createReportSchema = z.object({
  bookingId: z.string().min(1),
  reason: z.enum(ALLOWED_REASONS),
  details: z.string().max(1000).optional(),
  evidenceUrl: z
    .string()
    .trim()
    .max(1000)
    .refine((v) => v === "" || isAllowedMediaUrl(v), "Evidence must be an uploaded image URL")
    .optional()
    .nullable(),
});

reportsRouter.post("/", requireAuth, async (req, res) => {
  const parsed = createReportSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });

  const { bookingId, reason, details } = parsed.data;
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { tool: true } });
  if (!booking) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Booking not found" } });

  const isBorrower = booking.borrowerId === req.auth!.userId;
  const isOwner = booking.tool.ownerId === req.auth!.userId;
  if (!isBorrower && !isOwner) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "You can only report bookings you are part of" } });
  }

  // Reports stay open after return so damaged or problematic items can still be reported.
  const allowedStatuses = ["APPROVED", "IN_TRANSIT", "PICKED_UP", "RETURNING", "RETURNED", "OVERDUE"];
  if (!allowedStatuses.includes(booking.status)) {
    return res.status(400).json({ error: { code: "INVALID_STATUS", message: "Report can be filed after a booking is approved, in transit, picked up, returning, returned, or overdue" } });
  }

  const targetUserId = isBorrower ? booking.tool.ownerId : booking.borrowerId;
  if (targetUserId === req.auth!.userId) {
    return res.status(400).json({ error: { code: "INVALID_TARGET", message: "Cannot report yourself" } });
  }

  // Prevent duplicate open report for same booking/reporter/reason
  const existing = await prisma.report.findFirst({
    where: { bookingId, reporterId: req.auth!.userId, reason, status: { in: ["OPEN", "REVIEWED"] } },
    select: { id: true },
  });
  if (existing) {
    return res.status(409).json({ error: { code: "DUPLICATE_REPORT", message: "A similar report is already open for this booking" } });
  }

  const report = await prisma.report.create({
    data: {
      bookingId,
      toolId: booking.toolId,
      targetUserId,
      reporterId: req.auth!.userId,
      reason,
      details: details?.trim() || undefined,
      evidenceUrl: parsed.data.evidenceUrl || undefined,
    },
  });
  return res.status(201).json({ report });
});

reportsRouter.get("/mine", requireAuth, async (req, res) => {
  const reports = await prisma.report.findMany({ where: { reporterId: req.auth!.userId }, orderBy: { createdAt: "desc" } });
  return res.json({ reports });
});

reportsRouter.get("/", requireAuth, async (req, res) => {
  const me = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { role: true } });
  if (me?.role !== "ADMIN") return res.status(403).json({ error: { code: "FORBIDDEN", message: "Admin only" } });
  const reports = await prisma.report.findMany({
    include: {
      reporter: { select: { id: true, name: true } },
      tool: { select: { id: true, title: true, ownerId: true } },
      events: { orderBy: { createdAt: "desc" }, take: 20 },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return res.json({ reports });
});

reportsRouter.patch("/:id/status", requireAuth, async (req, res) => {
  const me = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { role: true } });
  if (me?.role !== "ADMIN") return res.status(403).json({ error: { code: "FORBIDDEN", message: "Admin only" } });
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const status = typeof req.body?.status === "string" ? req.body.status : "";
  const adminNote = typeof req.body?.adminNote === "string" ? req.body.adminNote.slice(0, 1000) : undefined;
  const allowed = ["OPEN", "REVIEWED", "DISMISSED", "RESOLVED"];
  if (!allowed.includes(status)) return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid status" } });

  const existing = await prisma.report.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Report not found" } });

  const result = await prisma.$transaction(async (tx) => {
    const report = await tx.report.update({
      where: { id },
      data: {
        status,
        adminNote,
        resolvedAt: status === "RESOLVED" || status === "DISMISSED" ? new Date() : null,
      },
    });

    await tx.reportEvent.create({
      data: {
        reportId: id,
        adminId: req.auth!.userId,
        fromStatus: existing.status,
        toStatus: status,
        note: adminNote ?? null,
      },
    });

    // When proven right (RESOLVED), deduct trust once from the reported target.
    if (status === "RESOLVED" && existing.status !== "RESOLVED" && existing.targetUserId) {
      const serious = ["NO_RETURN", "DAMAGED_ITEM", "ITEM_RETURNED_BROKEN", "MISUSE"];
      const penalty = serious.includes(existing.reason) ? 15 : 10;
      const target = await tx.user.findUnique({ where: { id: existing.targetUserId }, select: { trustScore: true } });
      if (target) {
        await tx.user.update({ where: { id: existing.targetUserId }, data: { trustScore: clampTrust(target.trustScore, -penalty) } });
      }
      return { report, trustPenalty: penalty };
    }

    return { report, trustPenalty: 0 };
  });

  void pushToUser(existing.reporterId, "Report update", `Your report is now marked ${status}.`, { reportId: id }).catch(() => {});
  return res.json(result);
});
