CREATE TYPE "public"."business_verification_status" AS ENUM('unverified', 'pending', 'verified', 'rejected');--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "verification_status" "business_verification_status" DEFAULT 'unverified' NOT NULL;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "verification_notes" text;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "verified_at" timestamp;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "verified_by_admin_id" text;