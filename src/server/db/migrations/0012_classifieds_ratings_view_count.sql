CREATE TABLE "classified_ratings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"reviewer_id" text NOT NULL,
	"rating" integer NOT NULL,
	"review_text" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "classified_ratings_listing_reviewer_unique" UNIQUE("listing_id","reviewer_id"),
	CONSTRAINT "classified_ratings_rating_range" CHECK ("classified_ratings"."rating" >= 1 AND "classified_ratings"."rating" <= 5)
);
--> statement-breakpoint
ALTER TABLE "classifieds" ADD COLUMN "view_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "classified_ratings" ADD CONSTRAINT "classified_ratings_listing_id_classifieds_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."classifieds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "classified_ratings" ADD CONSTRAINT "classified_ratings_reviewer_id_user_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;