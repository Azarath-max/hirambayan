-- Structured handoff form replaces free chat between lender and borrower.
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "handoffDetails" TEXT;
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "handoffDetailsStatus" TEXT NOT NULL DEFAULT 'NONE';
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "handoffDetailsFilledAt" TIMESTAMP(3);
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "handoffDetailsConfirmedAt" TIMESTAMP(3);
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "handoffDetailsChangeNote" TEXT;

CREATE TABLE IF NOT EXISTS "HandoffUpdate" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "body" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),
    CONSTRAINT "HandoffUpdate_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "HandoffUpdate_recipientId_readAt_idx" ON "HandoffUpdate"("recipientId", "readAt");
CREATE INDEX IF NOT EXISTS "HandoffUpdate_bookingId_idx" ON "HandoffUpdate"("bookingId");

-- Free chat is retired now that handoff details use the structured form.
DROP TABLE IF EXISTS "Message";
