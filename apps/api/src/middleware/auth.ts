import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../env.js";
import { prisma } from "../prisma.js";

export type AuthPayload = { userId: string; role: string };

declare global {
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

type TokenPayload = { userId?: string; tv?: number };

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Missing bearer token" } });
  }
  const token = header.slice("Bearer ".length);
  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET) as TokenPayload;
  } catch {
    return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Invalid or expired token" } });
  }
  if (!payload.userId) {
    return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Invalid token" } });
  }
  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, role: true, deletedAt: true, tokenVersion: true },
    });
    if (!user || user.deletedAt) {
      return res.status(401).json({ error: { code: "ACCOUNT_DISABLED", message: "This account is no longer active" } });
    }
    if ((payload.tv ?? 0) !== user.tokenVersion) {
      return res.status(401).json({ error: { code: "TOKEN_REVOKED", message: "Session expired. Please log in again." } });
    }
    req.auth = { userId: user.id, role: user.role };
    return next();
  } catch (err) {
    return next(err);
  }
}
