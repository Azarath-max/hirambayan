import { Router } from "express";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";

export const uploadsRouter = Router();

const uploadSchema = z.object({
  // data URL: data:image/jpeg;base64,...
  dataUrl: z.string().min(20).max(7_000_000),
  filename: z.string().max(120).optional(),
});

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/heic": ".heic",
};

uploadsRouter.post("/", requireAuth, async (req, res) => {
  const parsed = uploadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }

  const match = parsed.data.dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    return res.status(400).json({ error: { code: "INVALID_IMAGE", message: "Expected a base64 image data URL" } });
  }

  const mime = match[1].toLowerCase();
  const ext = MIME_TO_EXT[mime];
  if (!ext) {
    return res.status(400).json({ error: { code: "UNSUPPORTED_IMAGE_TYPE", message: "Supported: jpg, png, webp, heic" } });
  }

  const buffer = Buffer.from(match[2], "base64");
  // ~5 MB decoded cap
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    return res.status(400).json({ error: { code: "IMAGE_TOO_LARGE", message: "Image must be 5MB or smaller" } });
  }

  const uploadsDir = path.resolve(process.cwd(), "uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });
  const name = `${Date.now()}-${randomUUID()}${ext}`;
  fs.writeFileSync(path.join(uploadsDir, name), buffer);

  const urlPath = `/uploads/${name}`;
  return res.status(201).json({ url: urlPath, mime, size: buffer.length });
});
