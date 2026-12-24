import { env } from "./env.js";
import { prisma } from "./prisma.js";
import { app } from "./app.js";
import { purgeExpiredRateLimits } from "./middleware/rateLimit.js";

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
