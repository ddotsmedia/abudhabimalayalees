CREATE TYPE "public"."inquiry_outcome" AS ENUM('pending', 'contacted', 'won', 'lost');--> statement-breakpoint
CREATE TABLE "business_profile_views" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"viewed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inquiries" ADD COLUMN "outcome" "inquiry_outcome" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "business_profile_views" ADD CONSTRAINT "business_profile_views_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "business_profile_views_business_id_viewed_at_idx" ON "business_profile_views" USING btree ("business_id","viewed_at");