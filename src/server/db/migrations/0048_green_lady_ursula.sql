CREATE TYPE "public"."business_verification_level" AS ENUM('unverified', 'basic', 'advanced', 'premium');--> statement-breakpoint
ALTER TYPE "public"."business_document_type" ADD VALUE 'vat_certificate';--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "verification_level" "business_verification_level" DEFAULT 'unverified' NOT NULL;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "verification_checked_at" timestamp;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "address_verified_at" timestamp;--> statement-breakpoint
CREATE INDEX "businesses_verification_level_idx" ON "businesses" USING btree ("verification_level");