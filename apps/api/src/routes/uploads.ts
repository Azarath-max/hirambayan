import { Router } from "express";
import { randomUUID, createHash } from "crypto";
import fs from "fs";
import path from "path";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { env } from "../env.js";
import { simpleRateLimit } from "../middleware/rateLimit.js";
import { detectImageMime } from "../files.js";

export const uploadsRouter = Router();

uploadsRouter.use(simpleRateLimit({ windowMs: 10 * 60 * 1000, max: 30, keyPrefix: "uploads" }));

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

function cloudinaryConfigured() {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

async function uploadToCloudinary(dataUrl: string): Promise<string> {
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = env.CLOUDINARY_FOLDER || "hirambayan";
  // Signature must be over alphabetically sorted params (excluding file/api_key/resource_type)
  const toSign = `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
  const signature = createHash("sha1").update(toSign).digest("hex");

  const form = new FormData();
  form.append("file", dataUrl);
  form.append("api_key", env.CLOUDINARY_API_KEY);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", folder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`, {
    method: "POST",
    body: form,
  });
  const json = (await res.json()) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !json.secure_url) {
    throw new Error(json.error?.message || "Cloudinary upload failed");
  }
  return json.secure_url;
}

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

  const expectedMime = mime === "image/jpg" ? "image/jpeg" : mime;
  const detectedMime = detectImageMime(buffer);
  if (!detectedMime || detectedMime !== expectedMime) {
    return res.status(400).json({ error: { code: "INVALID_IMAGE_CONTENT", message: "File content does not match a supported image type." } });
  }

  if (cloudinaryConfigured()) {
    try {
      const url = await uploadToCloudinary(parsed.data.dataUrl);
      return res.status(201).json({ url, mime, size: buffer.length, storage: "cloudinary" });
    } catch (err) {
      console.error("Cloudinary upload failed", err);
      return res.status(502).json({ error: { code: "UPLOAD_FAILED", message: "Image upload failed. Please try again." } });
    }
  }

  // Local-dev fallback (ephemeral on hosts like Render)
  if (env.NODE_ENV === "production") {
    return res.status(503).json({ error: { code: "STORAGE_NOT_CONFIGURED", message: "Image storage is not configured on the server." } });
  }

  const uploadsDir = path.resolve(process.cwd(), "uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });
  const name = `${Date.now()}-${randomUUID()}${ext}`;
  fs.writeFileSync(path.join(uploadsDir, name), buffer);

  const urlPath = `/uploads/${name}`;
  return res.status(201).json({ url: urlPath, mime, size: buffer.length, storage: "local" });
});
