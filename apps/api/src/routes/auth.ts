import { Router } from "express";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { env } from "../env.js";
import { requireAuth } from "../middleware/auth.js";
import { simpleRateLimit } from "../middleware/rateLimit.js";

export const authRouter = Router();

const authLimiter = simpleRateLimit({ windowMs: 10 * 60 * 1000, max: 30, keyPrefix: "auth" });

function signToken(user: { id: string; role: string; tokenVersion?: number }) {
  return jwt.sign({ userId: user.id, role: user.role, tv: user.tokenVersion ?? 0 }, env.JWT_SECRET, { expiresIn: "30d" });
}

function hashDeviceId(deviceId: string) {
  return createHash("sha256").update(deviceId).digest("hex");
}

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
  deviceId: z.string().trim().min(8).max(128).optional(),
});

async function findUserByNameCaseInsensitive(name: string) {
  const normalized = name.trim().toLowerCase();
  const byLower = await prisma.user.findUnique({ where: { nameLower: normalized } });
  if (byLower) return byLower;
  // Fallback for legacy accounts not yet backfilled (e.g., a failed duplicate-case migration).
  const legacy = await prisma.user.findMany({ where: { nameLower: null } });
  return legacy.find((u) => u.name.trim().toLowerCase() === normalized) ?? null;
}

function makeRecoveryCode() {
  // 16 hex chars = 64 bits; shown uppercase for easy copying.
  return randomBytes(8).toString("hex").toUpperCase();
}

authRouter.post("/register", authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }
  const { name, password, area, termsAccepted, deviceId } = parsed.data;
  if (!termsAccepted) {
    return res.status(400).json({ error: { code: "TERMS_REQUIRED", message: "Please accept the Terms and Privacy Policy to create an account." } });
  }
  const normalizedName = name.trim();
  const nameLower = normalizedName.toLowerCase();
  const existing = await findUserByNameCaseInsensitive(normalizedName);
  if (existing) {
    return res.status(409).json({ error: { code: "NAME_TAKEN", message: "This alias is already taken. Try another or log in." } });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const recoveryCode = makeRecoveryCode();
  const recoveryCodeHash = await bcrypt.hash(recoveryCode, 10);
  let user;
  try {
    user = await prisma.user.create({
      data: {
        name: normalizedName,
        nameLower,
        passwordHash,
        area,
        termsAcceptedAt: new Date(),
        termsVersion: "v1",
        recoveryCodeHash,
        deviceHash: deviceId ? hashDeviceId(deviceId) : null,
      },
      select: { id: true, name: true, email: true, area: true, bio: true, avatarUrl: true, role: true, trustScore: true, createdAt: true },
    });
  } catch (err: any) {
    if (err?.code === "P2002") {
      return res.status(409).json({ error: { code: "NAME_TAKEN", message: "This alias is already taken. Try another or log in." } });
    }
    throw err;
  }
  const token = signToken({ id: user.id, role: user.role, tokenVersion: 0 });
  return res.status(201).json({ user, token, recoveryCode });
});

const loginSchema = z.object({
  name: z.string().trim().min(1),
  password: z.string().min(1),
});

authRouter.post("/login", authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }
  const { name, password } = parsed.data;
  const user = await findUserByNameCaseInsensitive(name);
  if (!user || user.deletedAt) {
    return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid name or password" } });
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid name or password" } });
  }
  const token = signToken(user);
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
  const data: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.name) {
    const nameLower = parsed.data.name.trim().toLowerCase();
    const taken = await prisma.user.findUnique({ where: { nameLower }, select: { id: true } });
    if (taken && taken.id !== req.auth!.userId) {
      return res.status(409).json({ error: { code: "NAME_TAKEN", message: "This alias is already taken." } });
    }
    data.name = parsed.data.name.trim();
    data.nameLower = nameLower;
  }
  try {
    const user = await prisma.user.update({
      where: { id: req.auth!.userId },
      data,
      select: { id: true, name: true, email: true, area: true, bio: true, avatarUrl: true, role: true, trustScore: true, createdAt: true },
    });
    return res.json({ user });
  } catch (err: any) {
    if (err?.code === "P2002") {
      return res.status(409).json({ error: { code: "NAME_TAKEN", message: "This alias is already taken." } });
    }
    throw err;
  }
});

const recoverSchema = z.object({
  name: z.string().trim().min(1),
  recoveryCode: z.string().trim().min(6).max(64),
  newPassword: z.string().min(8).max(100),
});

authRouter.post("/recover", authLimiter, async (req, res) => {
  const parsed = recoverSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  const user = await findUserByNameCaseInsensitive(parsed.data.name);
  if (!user || user.deletedAt || !user.recoveryCodeHash) {
    return res.status(400).json({ error: { code: "RECOVERY_FAILED", message: "Recovery failed. Check your alias and recovery code." } });
  }
  const ok = await bcrypt.compare(parsed.data.recoveryCode.trim().toUpperCase(), user.recoveryCodeHash);
  if (!ok) return res.status(400).json({ error: { code: "RECOVERY_FAILED", message: "Recovery failed. Check your alias and recovery code." } });
  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  const recoveryCode = makeRecoveryCode();
  const recoveryCodeHash = await bcrypt.hash(recoveryCode, 10);
  // Rotate the recovery code and invalidate existing sessions.
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, recoveryCodeHash, tokenVersion: { increment: 1 } },
  });
  return res.json({ ok: true, recoveryCode });
});

const pushTokenSchema = z.object({ expoPushToken: z.string().min(10).max(200) });

authRouter.post("/push-token", requireAuth, async (req, res) => {
  const parsed = pushTokenSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  await prisma.user.update({ where: { id: req.auth!.userId }, data: { expoPushToken: parsed.data.expoPushToken } });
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
  const tombstone = `deleted_${user.id}`;
  await prisma.$transaction(async (tx) => {
    // Hide active listings so a deleted profile disappears from discovery.
    await tx.tool.updateMany({ where: { ownerId: user.id, isActive: true }, data: { isActive: false } });
    await tx.user.update({
      where: { id: user.id },
      data: {
        name: tombstone,
        nameLower: tombstone.toLowerCase(),
        email: null,
        area: null,
        bio: null,
        avatarUrl: null,
        recoveryCodeHash: null,
        expoPushToken: null,
        deviceHash: null,
        deletedAt: new Date(),
        tokenVersion: { increment: 1 },
      },
    });
  });
  return res.json({ ok: true });
});
