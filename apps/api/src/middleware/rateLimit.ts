import type { Request, Response, NextFunction } from "express";

type Entry = { count: number; resetAt: number };
const buckets = new Map<string, Entry>();

export function simpleRateLimit(opts: { windowMs: number; max: number; keyPrefix: string }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = `${opts.keyPrefix}:${ip}`;
    const now = Date.now();
    const entry = buckets.get(key);
    if (!entry || entry.resetAt < now) {
      buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > opts.max) {
      return res.status(429).json({ error: { code: "RATE_LIMITED", message: "Too many requests. Try again later." } });
    }
    return next();
  };
}
