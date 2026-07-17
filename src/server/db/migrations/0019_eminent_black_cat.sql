CREATE TYPE "public"."career_level" AS ENUM('entry', 'mid', 'senior', 'exec', 'entrepreneur');--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "career_level" "career_level";--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "professional_summary" text;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "looking_for" text;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "interests_areas" text;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "profile_completeness_score" integer DEFAULT 0 NOT NULL;