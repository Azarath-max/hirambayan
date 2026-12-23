// Safe production migration runner.
// - Fresh database: runs the baseline migration then any later migrations.
// - Existing database without migration history (created earlier with `prisma db push`):
//   checks for case-variant duplicate aliases, marks the baseline (and hardening, if that schema
//   is already present from a `db push` deploy) as applied, then deploys any remaining migrations.
import { execFileSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const schema = "prisma/schema.postgres.prisma";
const BASELINE = "20261224000000_init";
const HARDENING = "20261224000001_hardening";

function runPrisma(args) {
  execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", ["prisma", ...args, "--schema", schema], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
}

async function main() {
  const prisma = new PrismaClient();
  let migrated = null;
  let hasUser = null;
  let hasHardening = false;
  let dupes = [];

  try {
    const rows = await prisma.$queryRawUnsafe(
      `SELECT
         to_regclass('public."_prisma_migrations"')::text AS mig,
         to_regclass('public."User"')::text AS usr,
         to_regclass('public."RateLimit"')::text AS rl,
         EXISTS (
           SELECT 1 FROM information_schema.columns
           WHERE table_schema = 'public' AND table_name = 'User' AND column_name = 'tokenVersion'
         ) AS tv,
         EXISTS (
           SELECT 1 FROM information_schema.columns
           WHERE table_schema = 'public' AND table_name = 'Booking' AND column_name = 'trustDelta'
         ) AS td`
    );
    migrated = rows?.[0]?.mig ?? null;
    hasUser = rows?.[0]?.usr ?? null;
    hasHardening = Boolean(rows?.[0]?.rl && rows?.[0]?.tv && rows?.[0]?.td);

    if (!migrated && hasUser) {
      dupes = await prisma.$queryRawUnsafe(
        `SELECT lower("name") AS alias, count(*)::int AS n FROM "User" GROUP BY lower("name") HAVING count(*) > 1`
      );
    }
  } finally {
    await prisma.$disconnect();
  }

  if (!migrated && hasUser) {
    if (Array.isArray(dupes) && dupes.length > 0) {
      console.error(
        `[migrate] Found aliases that differ only by letter case: ${dupes
          .map((d) => `${d.alias} (${d.n})`)
          .join(", ")}. Rename duplicates before deploying so the unique case-insensitive alias index can be created.`
      );
      process.exit(1);
    }
    console.log(`[migrate] Existing schema detected without migration history; baselining ${BASELINE}`);
    runPrisma(["migrate", "resolve", "--applied", BASELINE]);
    if (hasHardening) {
      console.log(`[migrate] Hardening schema already present; baselining ${HARDENING}`);
      runPrisma(["migrate", "resolve", "--applied", HARDENING]);
    }
  }
  runPrisma(["migrate", "deploy"]);
}

main().catch((err) => {
  console.error("[migrate] Failed", err);
  process.exit(1);
});
