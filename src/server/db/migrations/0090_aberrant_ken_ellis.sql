CREATE TYPE "public"."business_owner_designation" AS ENUM('owner', 'co_owner', 'manager', 'director', 'other');--> statement-breakpoint
CREATE TYPE "public"."price_tier" AS ENUM('budget', 'mid', 'upscale', 'luxury');--> statement-breakpoint
CREATE TABLE "business_owners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"full_name" varchar(200),
	"nationality" varchar(100),
	"emirates_id" varchar(20),
	"date_of_birth" timestamp,
	"designation" "business_owner_designation" DEFAULT 'owner' NOT NULL,
	"id_document_url" text,
	"id_ocr_extracted_data" jsonb,
	"id_owner_confirmed" boolean DEFAULT false NOT NULL,
	"contact_phone" varchar(40),
	"contact_mobile" varchar(40),
	"contact_email" varchar(120),
	"signature_url" text,
	"signature_source" varchar(20),
	"bank_name" varchar(150),
	"bank_account_number_ciphertext" text,
	"bank_account_number_last4" varchar(4),
	"bank_account_holder_name" varchar(200),
	"bank_iban_ciphertext" text,
	"bank_iban_last4" varchar(4),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_owners_business_id_unique" UNIQUE("business_id")
);
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "specialization_tags" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "price_tier" "price_tier";--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "service_areas" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "service_radius_km" integer;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "legal_agreements" jsonb;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "registration_completed_at" timestamp;--> statement-breakpoint
ALTER TABLE "business_owners" ADD CONSTRAINT "business_owners_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;