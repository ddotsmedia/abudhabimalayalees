CREATE TYPE "public"."fraud_flag_type" AS ENUM('new_seller_high_price', 'duplicate_photos', 'scam_keywords', 'too_many_edits');--> statement-breakpoint
CREATE TABLE "fraud_flags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"flag_type" "fraud_flag_type" NOT NULL,
	"risk_score" integer NOT NULL,
	"flagged_at" timestamp DEFAULT now() NOT NULL,
	"manual_review_needed" boolean DEFAULT false NOT NULL,
	"admin_notes" text,
	CONSTRAINT "fraud_flags_listing_type_unique" UNIQUE("listing_id","flag_type")
);
--> statement-breakpoint
CREATE TABLE "photo_hashes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"hash" text NOT NULL,
	"listing_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "classifieds" ADD COLUMN "needs_review" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "fraud_flags" ADD CONSTRAINT "fraud_flags_listing_id_classifieds_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."classifieds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photo_hashes" ADD CONSTRAINT "photo_hashes_listing_id_classifieds_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."classifieds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "photo_hashes_hash_idx" ON "photo_hashes" USING btree ("hash");