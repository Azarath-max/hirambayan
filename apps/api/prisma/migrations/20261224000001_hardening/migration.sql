-- User: case-insensitive alias lookup, token revocation, device linking, new-account trust start
ALTER TABLE "User" ADD COLUMN "nameLower" TEXT;
UPDATE "User" SET "nameLower" = lower("name");
ALTER TABLE "User" ALTER COLUMN "nameLower" SET NOT NULL;
CREATE UNIQUE INDEX "User_nameLower_key" ON "User"("nameLower");

ALTER TABLE "User" ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "User" ADD COLUMN "deviceHash" TEXT;
CREATE INDEX "User_deviceHash_idx" ON "User"("deviceHash");
ALTER TABLE "User" ALTER COLUMN "trustScore" SET DEFAULT 60;

-- Booking: signed trust change applied on return
ALTER TABLE "Booking" ADD COLUMN "trustDelta" INTEGER NOT NULL DEFAULT 0;

-- Report audit trail
CREATE TABLE "ReportEvent" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "fromStatus" TEXT,
    "toStatus" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReportEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ReportEvent_reportId_idx" ON "ReportEvent"("reportId");
ALTER TABLE "ReportEvent" ADD CONSTRAINT "ReportEvent_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Shared fixed-window rate limits
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);
