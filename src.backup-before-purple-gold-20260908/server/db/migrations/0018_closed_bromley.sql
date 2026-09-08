CREATE TYPE "public"."profile_visibility" AS ENUM('public', 'members_only', 'private');--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "profile_visibility" "profile_visibility" DEFAULT 'public' NOT NULL;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "visibility_rules" jsonb;