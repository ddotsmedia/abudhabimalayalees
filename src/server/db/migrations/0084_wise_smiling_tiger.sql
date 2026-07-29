CREATE TYPE "public"."freelance_service_type" AS ENUM('coding', 'design', 'writing', 'consulting', 'other');--> statement-breakpoint
CREATE TYPE "public"."notice_period" AS ENUM('immediately', 'two_weeks', 'one_month', 'three_months');--> statement-breakpoint
CREATE TYPE "public"."professional_role" AS ENUM('job_seeker', 'freelancer', 'business_owner', 'educator', 'recruiter');--> statement-breakpoint
CREATE TYPE "public"."relocation_preference" AS ENUM('local', 'open_to_relocate', 'remote_only');--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "professional_role" "professional_role";--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "freelance_service_type" "freelance_service_type";--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "relocation_preference" "relocation_preference";--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "resume_url" text;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "resume_parsed_at" timestamp;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "employment_types_interested" jsonb;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "job_categories_interested" jsonb;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "work_arrangements_interested" jsonb;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "salary_expectation_min" integer;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "salary_expectation_max" integer;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "salary_expectation_flexible" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "notice_period" "notice_period";--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "open_to_work" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "registration_step" integer DEFAULT 1 NOT NULL;