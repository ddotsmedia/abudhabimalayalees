CREATE TYPE "public"."citation_status" AS ENUM('not_submitted', 'submitted', 'listed', 'verified', 'needs_update');--> statement-breakpoint
CREATE TABLE "business_citations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"directory_key" varchar(60) NOT NULL,
	"status" "citation_status" DEFAULT 'not_submitted' NOT NULL,
	"listing_url" text,
	"submitted_at" timestamp,
	"last_verified_at" timestamp,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_citations_business_directory_unique" UNIQUE("business_id","directory_key")
);
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "gmb_url" varchar(500);--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "nap_verified_at" timestamp;--> statement-breakpoint
ALTER TABLE "business_citations" ADD CONSTRAINT "business_citations_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "business_citations_business_id_idx" ON "business_citations" USING btree ("business_id");