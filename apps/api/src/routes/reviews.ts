import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const reviewsRouter = Router();

const createReviewSchema = z.object({
  bookingId: z.string().min(1),
  targetUserId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

reviewsRouter.post("/", requireAuth, async (req, res) => {
  const parsed = createReviewSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  const { bookingId, targetUserId, rating, comment } = parsed.data;

  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { tool: true } });
  if (!booking) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Booking not found" } });
  if (booking.borrowerId !== req.auth!.userId && booking.tool.ownerId !== req.auth!.userId) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Not allowed" } });
  }
  if (booking.status !== "RETURNED") {
    return res.status(400).json({ error: { code: "INVALID_STATUS", message: "Can only review after return" } });
  }
  const allowedTargets = [booking.borrowerId, booking.tool.ownerId];
  if (!allowedTargets.includes(targetUserId) || targetUserId === req.auth!.userId) {
    return res.status(400).json({ error: { code: "INVALID_TARGET", message: "Invalid review target" } });
  }

  const [author, target] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { deviceHash: true } }),
    prisma.user.findUnique({ where: { id: targetUserId }, select: { deviceHash: true } }),
  ]);
  if (author?.deviceHash && target?.deviceHash && author.deviceHash === target.deviceHash) {
    return res.status(403).json({ error: { code: "SAME_DEVICE", message: "Reviews between accounts on the same device are not allowed." } });
  }

  const review = await prisma.review.create({
    data: { bookingId, toolId: booking.toolId, targetUserId, authorId: req.auth!.userId, rating, comment },
  });
  return res.status(201).json({ review });
});

reviewsRouter.get("/user/:id", async (req, res) => {
  const targetUserId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const reviews = await prisma.review.findMany({
    where: { targetUserId },
    include: { author: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  return res.json({ reviews, averageRating: avg, count: reviews.length });
});
