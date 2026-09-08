CREATE TYPE "public"."review_flagged_reason" AS ENUM('spam', 'inappropriate', 'fake', 'competitor');--> statement-breakpoint
CREATE TYPE "public"."review_moderation_status" AS ENUM('pending', 'approved', 'rejected', 'flagged');--> statement-breakpoint
CREATE TABLE "business_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"reviewer_id" text NOT NULL,
	"rating" integer NOT NULL,
	"review_text" text,
	"owner_reply_text" text,
	"owner_replied_at" timestamp,
	"moderation_status" "review_moderation_status" DEFAULT 'pending' NOT NULL,
	"moderation_notes" text,
	"flagged_reason" "review_flagged_reason",
	"reviewed_by_admin_id" text,
	"reviewed_at" timestamp,
	"risk_score" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_reviews_business_reviewer_unique" UNIQUE("business_id","reviewer_id"),
	CONSTRAINT "business_reviews_rating_range" CHECK ("business_reviews"."rating" >= 1 AND "business_reviews"."rating" <= 5)
);
--> statement-breakpoint
ALTER TABLE "business_reviews" ADD CONSTRAINT "business_reviews_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_reviews" ADD CONSTRAINT "business_reviews_reviewer_id_user_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "business_reviews_business_id_moderation_status_idx" ON "business_reviews" USING btree ("business_id","moderation_status");--> statement-breakpoint
CREATE INDEX "business_reviews_moderation_status_risk_score_idx" ON "business_reviews" USING btree ("moderation_status","risk_score");