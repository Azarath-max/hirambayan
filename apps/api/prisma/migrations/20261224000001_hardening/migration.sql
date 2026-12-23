-- User: case-insensitive alias lookup, token revocation, device linking, new-account trust start
-- Written to be safe even if some changes were already applied (e.g., by an earlier `prisma db push`).
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "nameLower" TEXT;
UPDATE "User" SET "nameLower" = lower("name") WHERE "nameLower" IS NULL;
ALTER TABLE "User" ALTER COLUMN "nameLower" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "User_nameLower_key" ON "User"("nameLower");

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "deviceHash" TEXT;
CREATE INDEX IF NOT EXISTS "User_deviceHash_idx" ON "User"("deviceHash");
ALTER TABLE "User" ALTER COLUMN "trustScore" SET DEFAULT 60;

-- Booking: signed trust change applied on return
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "trustDelta" INTEGER NOT NULL DEFAULT 0;

-- Report audit trail
CREATE TABLE IF NOT EXISTS "ReportEvent" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "fromStatus" TEXT,
    "toStatus" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReportEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ReportEvent_reportId_idx" ON "ReportEvent"("reportId");
DO $$ BEGIN
    ALTER TABLE "ReportEvent" ADD CONSTRAINT "ReportEvent_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Shared fixed-window rate limits
CREATE TABLE IF NOT EXISTS "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);
