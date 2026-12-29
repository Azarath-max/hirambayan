-- Booking: separate structured delivery plan from free-text handoff note.
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "deliveryPlan" TEXT;
