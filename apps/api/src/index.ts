import "express-async-errors";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "path";
import fs from "fs";
import { env } from "./env.js";
import { prisma } from "./prisma.js";
import { authRouter } from "./routes/auth.js";
import { toolsRouter } from "./routes/tools.js";
import { bookingsRouter } from "./routes/bookings.js";
import { uploadsRouter } from "./routes/uploads.js";
import { reviewsRouter } from "./routes/reviews.js";
import { reportsRouter } from "./routes/reports.js";
import { adminRouter } from "./routes/admin.js";
import { purgeExpiredRateLimits } from "./middleware/rateLimit.js";

const app = express();

// Single reverse proxy (Render) in front of the app; needed for real client IPs in rate limits.
app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
if (env.CORS_ORIGIN === "*" && env.NODE_ENV === "production") {
  console.warn("CORS_ORIGIN is '*' in production. Set it to your exact web origins.");
}
if (env.NODE_ENV === "production" && !(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET)) {
  console.warn("Cloudinary env vars are not fully configured; production uploads will fail with 503.");
}
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json({ limit: "8mb" }));
app.use((req, res, next) => {
  const id = (req.headers["x-request-id"] as string) || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  res.setHeader("x-request-id", id);
  const start = Date.now();
  res.on("finish", () => {
    const ms = Date.now() - start;
    console.log(JSON.stringify({ level: "info", msg: "request", id, method: req.method, path: req.path, status: res.statusCode, ms }));
  });
  next();
});
app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, service: "hirambayan-api", env: env.NODE_ENV, db: "ok", time: new Date().toISOString() });
  } catch {
    res.status(503).json({ ok: false, service: "hirambayan-api", env: env.NODE_ENV, db: "unreachable", time: new Date().toISOString() });
  }
});

app.use("/auth", authRouter);
app.use("/tools", toolsRouter);
app.use("/bookings", bookingsRouter);
app.use("/uploads", uploadsRouter);
app.use("/reviews", reviewsRouter);
app.use("/reports", reportsRouter);
app.use("/admin", adminRouter);

// Serve Expo web export in production (single-deploy option)
const webDist = path.resolve(process.cwd(), "../mobile/dist");
if (fs.existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/auth") || req.path.startsWith("/tools") || req.path.startsWith("/bookings") || req.path.startsWith("/uploads") || req.path.startsWith("/reviews") || req.path.startsWith("/reports") || req.path.startsWith("/admin") || req.path.startsWith("/health")) {
      return next();
    }
    return res.sendFile(path.join(webDist, "index.html"));
  });
}

// Central error fallback (keeps responses consistent for unexpected errors)
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  if (res.headersSent) return;
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unexpected server error" } });
});

let server: ReturnType<typeof app.listen> | null = null;

async function backfillNameLower() {
  // Legacy accounts created before the case-insensitive alias index may have no nameLower.
  const missing = await prisma.user.findMany({ where: { nameLower: null }, select: { id: true, name: true } });
  for (const u of missing) {
    try {
      await prisma.user.update({ where: { id: u.id }, data: { nameLower: u.name.trim().toLowerCase() } });
    } catch (err) {
      console.error(`Could not backfill nameLower for user ${u.id}`, err);
    }
  }
}

async function main() {
  await prisma.$connect();
  await backfillNameLower();
  server = app.listen(env.PORT, () => {
    console.log(`API listening on http://localhost:${env.PORT}`);
  });
  const cleanup = setInterval(() => {
    void purgeExpiredRateLimits();
  }, 10 * 60 * 1000);
  cleanup.unref();

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down...`);
    clearInterval(cleanup);
    server?.close(() => {
      prisma.$disconnect().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  console.error("Failed to start API", err);
  process.exit(1);
});
