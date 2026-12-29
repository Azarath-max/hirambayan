import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { TOOL_CATEGORIES, isValidCategory, normalizeCategory } from "../categories.js";

export const toolsRouter = Router();

const createHits = new Map<string, { count: number; resetAt: number; lastAt: number }>();
function canCreateTool(userId: string): { ok: true } | { ok: false; message: string } {
  const now = Date.now();
  const entry = createHits.get(userId);
  if (!entry || entry.resetAt < now) {
    createHits.set(userId, { count: 1, resetAt: now + 60 * 60 * 1000, lastAt: now });
    return { ok: true };
  }
  if (now - entry.lastAt < 30_000) return { ok: false, message: "Please wait a bit before posting another item." };
  if (entry.count >= 10) return { ok: false, message: "Post limit reached. Try again later." };
  entry.count += 1;
  entry.lastAt = now;
  return { ok: true };
}

const createToolSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().min(1).max(2000),
  category: z.string().min(1).max(60),
  condition: z.string().min(1).max(60),
  imageUrl: z.string().min(1, "Photo is required").max(2_000_000),
  listingType: z.enum(["LEND", "NEED", "GIVE"]).optional().default("LEND"),
  depositCents: z.number().int().nonnegative().optional(),
  feeCents: z.number().int().nonnegative().optional(),
});

toolsRouter.get("/categories", (_req, res) => {
  return res.json({ categories: TOOL_CATEGORIES });
});

toolsRouter.get("/", async (req, res) => {
  const rawCategory = typeof req.query.category === "string" ? req.query.category : undefined;
  const category = rawCategory ? normalizeCategory(rawCategory) : undefined;
  const q = typeof req.query.q === "string" ? req.query.q : undefined;
  const area = typeof req.query.area === "string" ? req.query.area.trim() : undefined;
  const listingType = typeof req.query.listingType === "string" ? req.query.listingType.toUpperCase() : undefined;

  if (category && !isValidCategory(category)) {
    return res.status(400).json({
      error: {
        code: "INVALID_CATEGORY",
        message: "Unknown category. Use GET /tools/categories for allowed values.",
        allowed: TOOL_CATEGORIES.map((c) => c.key),
      },
    });
  }
  if (listingType && !["LEND", "NEED", "GIVE"].includes(listingType)) {
    return res.status(400).json({ error: { code: "INVALID_LISTING_TYPE", message: "listingType must be LEND, NEED, or GIVE" } });
  }

  const tools = await prisma.tool.findMany({
    where: {
      isActive: true,
      ...(category ? { category } : {}),
      ...(listingType ? { listingType } : {}),
      ...(q ? { title: { contains: q } } : {}),
      ...(area ? { owner: { area: { contains: area } } } : {}),
    },
    include: {
      owner: { select: { id: true, name: true, area: true } },
      bookings: {
        where: { status: { in: ["APPROVED", "IN_TRANSIT", "PICKED_UP", "RETURNING"] } },
        select: { id: true, status: true, returnDueAt: true },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const mapped = tools.map(({ bookings, ...tool }) => ({
    ...tool,
    availability: bookings.length > 0 ? "BORROWED" : "AVAILABLE",
    activeBooking: bookings[0] ?? null,
  }));
  return res.json({ tools: mapped, ...(category ? { category } : {}), ...(listingType ? { listingType } : {}) });
});


toolsRouter.get("/mine", requireAuth, async (req, res) => {
  const tools = await prisma.tool.findMany({
    where: { ownerId: req.auth!.userId },
    include: { bookings: { where: { status: { in: ["APPROVED", "IN_TRANSIT", "PICKED_UP", "RETURNING"] } }, select: { id: true, status: true, returnDueAt: true }, take: 1 } },
    orderBy: { createdAt: "desc" },
  });
  const mapped = tools.map(({ bookings, ...tool }) => ({ ...tool, availability: bookings.length > 0 ? "BORROWED" : "AVAILABLE", activeBooking: bookings[0] ?? null }));
  return res.json({ tools: mapped });
});

toolsRouter.get("/:id", async (req, res) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const tool = await prisma.tool.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, area: true } },
      reviews: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!tool || !tool.isActive) {
    return res.status(404).json({ error: { code: "NOT_FOUND", message: "Tool not found" } });
  }
  return res.json({ tool });
});

toolsRouter.post("/", requireAuth, async (req, res) => {
  const parsed = createToolSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }

  const limit = canCreateTool(req.auth!.userId);
  if (!limit.ok) return res.status(429).json({ error: { code: "RATE_LIMITED", message: limit.message } });

  const activeCount = await prisma.tool.count({ where: { ownerId: req.auth!.userId, isActive: true } });
  if (activeCount >= 15) {
    return res.status(400).json({ error: { code: "LISTING_LIMIT", message: "You have too many active listings. Remove an old one before posting a new item." } });
  }

  const category = normalizeCategory(parsed.data.category);
  if (!isValidCategory(category)) {
    return res.status(400).json({
      error: {
        code: "INVALID_CATEGORY",
        message: "Unknown category. Use GET /tools/categories for allowed values.",
        allowed: TOOL_CATEGORIES.map((c) => c.key),
      },
    });
  }

  const tool = await prisma.tool.create({
    data: { ...parsed.data, category, ownerId: req.auth!.userId },
  });
  return res.status(201).json({ tool });
});


toolsRouter.delete("/:id", requireAuth, async (req, res) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const tool = await prisma.tool.findUnique({ where: { id }, include: { bookings: { select: { id: true }, take: 1 }, reviews: { select: { id: true }, take: 1 }, reports: { select: { id: true }, take: 1 } } });
  if (!tool) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Tool not found" } });
  if (tool.ownerId !== req.auth!.userId) return res.status(403).json({ error: { code: "FORBIDDEN", message: "Not allowed" } });

  const hasRefs = tool.bookings.length > 0 || tool.reviews.length > 0 || tool.reports.length > 0;
  if (!hasRefs) {
    await prisma.tool.delete({ where: { id } });
    return res.json({ ok: true, deleted: true });
  }

  // Keep record for booking/report history, but hide from active listings.
  await prisma.tool.update({ where: { id }, data: { isActive: false } });
  return res.json({ ok: true, deleted: false, archived: true });
});
