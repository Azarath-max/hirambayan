// Safe production migration runner.
// - Fresh database: runs the baseline migration then any later migrations.
// - Existing database created earlier with `prisma db push` (no _prisma_migrations table):
//   checks for case-variant duplicate aliases, marks the baseline as applied once, then deploys later migrations.
import { execFileSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const schema = "prisma/schema.postgres.prisma";
const BASELINE = "20261224000000_init";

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
  let dupes = [];

  try {
    const rows = await prisma.$queryRawUnsafe(
      `SELECT to_regclass('public."_prisma_migrations"')::text AS mig, to_regclass('public."User"')::text AS usr`
    );
    migrated = rows?.[0]?.mig ?? null;
    hasUser = rows?.[0]?.usr ?? null;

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
  }
  runPrisma(["migrate", "deploy"]);
}

main().catch((err) => {
  console.error("[migrate] Failed", err);
  process.exit(1);
});
