import type { Request, Response, NextFunction } from "express";
import { prisma } from "../prisma.js";

type MemoryEntry = { count: number; resetAt: number };
const memoryBuckets = new Map<string, MemoryEntry>();

function memoryLimit(key: string, windowMs: number, max: number): { blocked: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (memoryBuckets.size > 5000) {
    for (const [k, v] of memoryBuckets) if (v.resetAt < now) memoryBuckets.delete(k);
  }
  const entry = memoryBuckets.get(key);
  if (!entry || entry.resetAt < now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { blocked: false, retryAfterSec: 0 };
  }
  entry.count += 1;
  if (entry.count > max) {
    return { blocked: true, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { blocked: false, retryAfterSec: 0 };
}

export function simpleRateLimit(opts: { windowMs: number; max: number; keyPrefix: string }) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = `${opts.keyPrefix}:${ip}`;
    const now = new Date();

    try {
      // Fixed-window counter shared across instances via the database.
      await prisma.rateLimit.deleteMany({ where: { key, resetAt: { lt: now } } });
      const entry = await prisma.rateLimit.upsert({
        where: { key },
        create: { key, count: 1, resetAt: new Date(now.getTime() + opts.windowMs) },
        update: { count: { increment: 1 } },
      });
      if (entry.count > opts.max) {
        const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt.getTime() - now.getTime()) / 1000));
        res.setHeader("Retry-After", String(retryAfterSec));
        return res.status(429).json({ error: { code: "RATE_LIMITED", message: "Too many requests. Try again later." } });
      }
      return next();
    } catch (err) {
      // Database unavailable: fall back to per-instance memory limiting rather than failing open.
      console.error("Rate limit store failed, using memory fallback", err);
      const mem = memoryLimit(key, opts.windowMs, opts.max);
      if (mem.blocked) {
        res.setHeader("Retry-After", String(mem.retryAfterSec));
        return res.status(429).json({ error: { code: "RATE_LIMITED", message: "Too many requests. Try again later." } });
      }
      return next();
    }
  };
}

export async function purgeExpiredRateLimits() {
  try {
    await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } });
  } catch {}
}
