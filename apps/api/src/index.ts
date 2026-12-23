import express from "express";
import cors from "cors";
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

const app = express();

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

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "hirambayan-api", env: env.NODE_ENV, time: new Date().toISOString() });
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
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unexpected server error" } });
});

async function main() {
  await prisma.$connect();
  app.listen(env.PORT, () => {
    console.log(`API listening on http://localhost:${env.PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start API", err);
  process.exit(1);
});
