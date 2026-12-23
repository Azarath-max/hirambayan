import { Router } from "express";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { env } from "../env.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

const authHits = new Map<string, { count: number; resetAt: number }>();
function authRateLimit(req: import("express").Request, res: import("express").Response, next: import("express").NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const entry = authHits.get(ip);
  if (!entry || entry.resetAt < now) {
    authHits.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return next();
  }
  entry.count += 1;
  if (entry.count > 30) {
    return res.status(429).json({ error: { code: "RATE_LIMITED", message: "Too many attempts. Try again later." } });
  }
  return next();
}

authRouter.use(authRateLimit);

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Please enter an alias/nickname")
    .max(40)
    .regex(/^[a-zA-Z0-9 _.-]+$/, "Use letters, numbers, spaces, dot, underscore, or dash only."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(100),
  area: z.string().max(60).optional(),
  termsAccepted: z.boolean().optional(),
});

async function findUserByNameCaseInsensitive(name: string) {
  const trimmed = name.trim();
  const exact = await prisma.user.findUnique({ where: { name: trimmed } });
  if (exact) return exact;
  const users = await prisma.user.findMany();
  return users.find((u) => u.name.toLowerCase() === trimmed.toLowerCase()) ?? null;
}

function makeRecoveryCode() {
  return randomBytes(5).toString("hex").toUpperCase(); // 10 chars
}

authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }
  const { name, password, area, termsAccepted } = parsed.data;
  if (!termsAccepted) {
    return res.status(400).json({ error: { code: "TERMS_REQUIRED", message: "Please accept the Terms and Privacy Policy to create an account." } });
  }
  const normalizedName = name.trim();
  const existing = await findUserByNameCaseInsensitive(normalizedName);
  if (existing) {
    return res.status(409).json({ error: { code: "NAME_TAKEN", message: "This alias is already taken. Try another or log in." } });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const recoveryCode = makeRecoveryCode();
  const recoveryCodeHash = await bcrypt.hash(recoveryCode, 10);
  const user = await prisma.user.create({
    data: { name: normalizedName, passwordHash, area, termsAcceptedAt: new Date(), termsVersion: "v1", recoveryCodeHash },
    select: { id: true, name: true, email: true, area: true, bio: true, avatarUrl: true, role: true, trustScore: true, createdAt: true },
  });
  const token = jwt.sign({ userId: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: "30d" });
  return res.status(201).json({ user, token, recoveryCode });
});

const loginSchema = z.object({
  name: z.string().trim().min(1),
  password: z.string().min(1),
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }
  const { name, password } = parsed.data;
  const user = await findUserByNameCaseInsensitive(name);
  if (!user || (user as any).deletedAt) {
    return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid name or password" } });
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid name or password" } });
  }
  const token = jwt.sign({ userId: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: "30d" });
  return res.json({
    user: { id: user.id, name: user.name, email: user.email, area: user.area, bio: user.bio, avatarUrl: user.avatarUrl, role: user.role, trustScore: user.trustScore, createdAt: user.createdAt },
    token,
  });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    select: { id: true, name: true, email: true, area: true, bio: true, avatarUrl: true, role: true, trustScore: true, createdAt: true },
  });
  if (!user) return res.status(404).json({ error: { code: "NOT_FOUND", message: "User not found" } });
  return res.json({ user });
});

const updateMeSchema = z.object({
  name: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9 _.-]+$/, "Use letters, numbers, spaces, dot, underscore, or dash only.").optional(),
  area: z.string().max(60).optional(),
  bio: z.string().max(300).optional(),
  avatarUrl: z.string().max(2_000_000).optional().nullable(),
});

authRouter.patch("/me", requireAuth, async (req, res) => {
  const parsed = updateMeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  if (parsed.data.name) {
    const taken = await findUserByNameCaseInsensitive(parsed.data.name);
    if (taken && taken.id !== req.auth!.userId) {
      return res.status(409).json({ error: { code: "NAME_TAKEN", message: "This alias is already taken." } });
    }
  }
  const user = await prisma.user.update({
    where: { id: req.auth!.userId },
    data: { ...parsed.data, ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}) },
    select: { id: true, name: true, email: true, area: true, bio: true, avatarUrl: true, role: true, trustScore: true, createdAt: true },
  });
  return res.json({ user });
});

const recoverSchema = z.object({
  name: z.string().trim().min(1),
  recoveryCode: z.string().trim().min(6).max(64),
  newPassword: z.string().min(8).max(100),
});

authRouter.post("/recover", async (req, res) => {
  const parsed = recoverSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  const user = await findUserByNameCaseInsensitive(parsed.data.name);
  if (!user || (user as any).deletedAt || !(user as any).recoveryCodeHash) {
    return res.status(400).json({ error: { code: "RECOVERY_FAILED", message: "Recovery failed. Check your alias and recovery code." } });
  }
  const ok = await bcrypt.compare(parsed.data.recoveryCode.trim().toUpperCase(), (user as any).recoveryCodeHash);
  if (!ok) return res.status(400).json({ error: { code: "RECOVERY_FAILED", message: "Recovery failed. Check your alias and recovery code." } });
  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  const recoveryCode = makeRecoveryCode();
  const recoveryCodeHash = await bcrypt.hash(recoveryCode, 10);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash, recoveryCodeHash } });
  return res.json({ ok: true, recoveryCode });
});

const pushTokenSchema = z.object({ expoPushToken: z.string().min(10).max(200) });

authRouter.post("/push-token", requireAuth, async (req, res) => {
  const parsed = pushTokenSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  await prisma.user.update({ where: { id: req.auth!.userId }, data: { expoPushToken: parsed.data.expoPushToken } as any });
  return res.json({ ok: true });
});

const deleteMeSchema = z.object({ password: z.string().min(1) });

authRouter.delete("/me", requireAuth, async (req, res) => {
  const parsed = deleteMeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
  if (!user) return res.status(404).json({ error: { code: "NOT_FOUND", message: "User not found" } });
  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid password" } });
  const tombstone = `deleted_${user.id.slice(0, 8)}`;
  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: tombstone,
      email: null,
      area: null,
      bio: null,
      avatarUrl: null,
      recoveryCodeHash: null,
      expoPushToken: null,
      deletedAt: new Date(),
      // keep passwordHash as-is (account is disabled via deletedAt + name scramble)
    },
  });
  return res.json({ ok: true });
});