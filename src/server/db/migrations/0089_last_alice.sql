CREATE TYPE "public"."business_document_review_status" AS ENUM('queued', 'approved', 'rejected');--> statement-breakpoint
ALTER TYPE "public"."business_document_type" ADD VALUE 'bank_statement';--> statement-breakpoint
ALTER TYPE "public"."business_document_type" ADD VALUE 'id_copy';--> statement-breakpoint
ALTER TYPE "public"."business_document_type" ADD VALUE 'insurance';--> statement-breakpoint
ALTER TYPE "public"."business_document_type" ADD VALUE 'other';--> statement-breakpoint
CREATE TABLE "business_locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"label" varchar(120) NOT NULL,
	"emirate" varchar(60) NOT NULL,
	"area" varchar(120),
	"address" text NOT NULL,
	"phone" varchar(40),
	"whatsapp" varchar(40),
	"latitude" double precision,
	"longitude" double precision,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "holiday_hours" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "business_documents" ADD COLUMN "verification_id" varchar(30);--> statement-breakpoint
ALTER TABLE "business_documents" ADD COLUMN "review_status" "business_document_review_status" DEFAULT 'queued' NOT NULL;--> statement-breakpoint
ALTER TABLE "business_documents" ADD COLUMN "owner_confirmed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "business_documents" ADD COLUMN "ai_detected_type" "business_document_type";--> statement-breakpoint
ALTER TABLE "business_documents" ADD COLUMN "ai_confidence" double precision;--> statement-breakpoint
ALTER TABLE "business_documents" ADD COLUMN "reviewed_by_admin_id" text;--> statement-breakpoint
ALTER TABLE "business_documents" ADD COLUMN "reviewed_at" timestamp;--> statement-breakpoint
ALTER TABLE "business_documents" ADD COLUMN "review_notes" text;--> statement-breakpoint
ALTER TABLE "business_locations" ADD CONSTRAINT "business_locations_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "business_locations_business_id_idx" ON "business_locations" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "business_documents_business_id_idx" ON "business_documents" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "business_documents_review_status_idx" ON "business_documents" USING btree ("review_status");--> statement-breakpoint
ALTER TABLE "business_documents" ADD CONSTRAINT "business_documents_verification_id_unique" UNIQUE("verification_id");