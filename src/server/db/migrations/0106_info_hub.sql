CREATE TYPE "public"."info_kind" AS ENUM('verified', 'community_tip');--> statement-breakpoint
CREATE TYPE "public"."info_status" AS ENUM('draft', 'pending_review', 'published', 'rejected', 'archived');--> statement-breakpoint
CREATE TABLE "info_articles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" text,
	"kind" "info_kind" DEFAULT 'verified' NOT NULL,
	"category" varchar(40) NOT NULL,
	"title" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"summary" varchar(320),
	"content" text NOT NULL,
	"source_name" varchar(160),
	"source_url" text,
	"last_verified_at" timestamp,
	"language" varchar(2) DEFAULT 'en' NOT NULL,
	"status" "info_status" DEFAULT 'draft' NOT NULL,
	"review_note" text,
	"reviewed_by" text,
	"reviewed_at" timestamp,
	"published_at" timestamp,
	"views" integer DEFAULT 0 NOT NULL,
	"meta_title" varchar(255),
	"meta_description" varchar(320),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "info_articles_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "info_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"article_id" uuid NOT NULL,
	"user_id" text,
	"reason" varchar(20) NOT NULL,
	"note" varchar(500),
	"status" varchar(20) DEFAULT 'open' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "info_articles" ADD CONSTRAINT "info_articles_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "info_articles" ADD CONSTRAINT "info_articles_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "info_feedback" ADD CONSTRAINT "info_feedback_article_id_info_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."info_articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "info_feedback" ADD CONSTRAINT "info_feedback_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "info_articles_status_category_published_idx" ON "info_articles" USING btree ("status","category","published_at");--> statement-breakpoint
CREATE INDEX "info_articles_status_kind_idx" ON "info_articles" USING btree ("status","kind");--> statement-breakpoint
CREATE INDEX "info_feedback_article_idx" ON "info_feedback" USING btree ("article_id");--> statement-breakpoint
