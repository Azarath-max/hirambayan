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

  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const sort = req.query.sort === "created_asc" ? "asc" : "desc";
  const pageRaw = typeof req.query.page === "string" ? parseInt(req.query.page, 10) : 1;
  const limitRaw = typeof req.query.limit === "string" ? parseInt(req.query.limit, 10) : 100;
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? Math.floor(pageRaw) : 1;
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(100, Math.floor(limitRaw)) : 100;

  const where = q
    ? {
        OR: [
          { nameLower: { contains: q.toLowerCase() } },
          { area: { contains: q } },
          { id: { contains: q } },
          ...(["USER", "ADMIN"].includes(q.toUpperCase()) ? [{ role: q.toUpperCase() }] : []),
        ],
      }
    : {};

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: sort },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        name: true,
        email: true,
        area: true,
        bio: true,
        role: true,
        trustScore: true,
        createdAt: true,
        avatarUrl: true,
        deletedAt: true,
        deviceHash: true,
        _count: { select: { tools: true, bookings: true } },
      },
    }),
  ]);

  // Count other accounts sharing the same hashed device id (alt-account signal).
  const hashes = [...new Set(users.map((u) => u.deviceHash).filter((h): h is string => Boolean(h)))];
  const deviceCounts = hashes.length
    ? await prisma.user.groupBy({
        by: ["deviceHash"],
        where: { deviceHash: { in: hashes }, deletedAt: null },
        _count: { _all: true },
      })
    : [];
  const deviceMap = new Map(deviceCounts.map((d) => [d.deviceHash, d._count._all]));

  const mapped = users.map(({ deviceHash, ...u }) => ({
    ...u,
    linkedAccounts: deviceHash ? Math.max(0, (deviceMap.get(deviceHash) ?? 1) - 1) : 0,
  }));

  return res.json({ users: mapped, total, page, limit });
});
