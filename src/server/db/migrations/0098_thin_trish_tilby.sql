CREATE TYPE "public"."business_attribute_badge_type" AS ENUM('woman_owned', 'minority_owned', 'eco_friendly', 'award_winner');--> statement-breakpoint
CREATE TABLE "business_attribute_badges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"badge_type" "business_attribute_badge_type" NOT NULL,
	"notes" text,
	"assigned_by_admin_id" text,
	"assigned_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_attribute_badges_business_type_unique" UNIQUE("business_id","badge_type")
);
--> statement-breakpoint
ALTER TABLE "business_attribute_badges" ADD CONSTRAINT "business_attribute_badges_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "business_attribute_badges_business_id_idx" ON "business_attribute_badges" USING btree ("business_id");