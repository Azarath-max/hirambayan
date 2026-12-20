import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const reportsRouter = Router();

const createReportSchema = z.object({
  toolId: z.string().min(1).optional(),
  targetUserId: z.string().min(1).optional(),
  reason: z.string().min(3).max(200),
  details: z.string().max(2000).optional(),
});

reportsRouter.post("/", requireAuth, async (req, res) => {
  const parsed = createReportSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  const report = await prisma.report.create({ data: { ...parsed.data, reporterId: req.auth!.userId } });
  return res.status(201).json({ report });
});

reportsRouter.get("/mine", requireAuth, async (req, res) => {
  const reports = await prisma.report.findMany({ where: { reporterId: req.auth!.userId }, orderBy: { createdAt: "desc" } });
  return res.json({ reports });
});
