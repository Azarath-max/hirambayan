-- Booking: handoff method and optional meetup/pickup/delivery details.
-- Existing rows default to MEETUP (safe, broad public meet-up).
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "handoffMethod" TEXT NOT NULL DEFAULT 'MEETUP';
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "handoffNote" TEXT;
