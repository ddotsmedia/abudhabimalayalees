CREATE TYPE "public"."certificate_category" AS ENUM('quality', 'safety', 'environmental', 'industry_specific', 'other');--> statement-breakpoint
ALTER TABLE "certifications" ADD COLUMN "certificate_category" "certificate_category" DEFAULT 'other' NOT NULL;--> statement-breakpoint
ALTER TABLE "certifications" ADD COLUMN "display_priority" integer DEFAULT 0 NOT NULL;