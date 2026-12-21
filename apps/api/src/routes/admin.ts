import { Router } from "express";
import { prisma } from "../prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const adminRouter = Router();

adminRouter.use(requireAuth);

async function requireAdmin(userId: string) {
  const me = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  return me?.role === "ADMIN";
}

adminRouter.get("/users", async (req, res) => {
  const ok = await requireAdmin(req.auth!.userId);
  if (!ok) return res.status(403).json({ error: { code: "FORBIDDEN", message: "Admin only" } });

  const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
  const sort = req.query.sort === "created_asc" ? "asc" : "desc";

  const users = await prisma.user.findMany({
    orderBy: { createdAt: sort },
    select: {
      id: true,
      name: true,
      email: true,
      area: true,
      role: true,
      trustScore: true,
      createdAt: true,
      avatarUrl: true,
      _count: { select: { tools: true, bookings: true } },
    },
    take: 300,
  });

  const filtered = q
    ? users.filter((u) => {
        const hay = `${u.name} ${u.area ?? ""} ${u.id} ${u.role}`.toLowerCase();
        return hay.includes(q);
      })
    : users;

  return res.json({ users: filtered, total: filtered.length });
});
