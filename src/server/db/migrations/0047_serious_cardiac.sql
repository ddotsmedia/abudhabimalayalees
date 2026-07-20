ALTER TABLE "service_bookings" ADD COLUMN "customer_notes" text;--> statement-breakpoint
ALTER TABLE "service_bookings" ADD COLUMN "appointment_notes" text;--> statement-breakpoint
ALTER TABLE "service_bookings" ADD COLUMN "reminder_24h_sent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "service_bookings" ADD COLUMN "reminder_1h_sent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Added nullable first, backfilled, then constrained NOT NULL/UNIQUE —
-- defensive against this table already holding rows by the time this
-- runs (it was empty when this migration was authored, but a live
-- production table shouldn't have its safety depend on a point-in-time
-- observation staying true).
ALTER TABLE "service_bookings" ADD COLUMN "booking_confirmation_number" varchar(20);--> statement-breakpoint
UPDATE "service_bookings" SET "booking_confirmation_number" = 'ADM-' || upper(substr(md5(random()::text || "id"::text), 1, 8)) WHERE "booking_confirmation_number" IS NULL;--> statement-breakpoint
ALTER TABLE "service_bookings" ALTER COLUMN "booking_confirmation_number" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "service_bookings" ADD CONSTRAINT "service_bookings_booking_confirmation_number_unique" UNIQUE("booking_confirmation_number");