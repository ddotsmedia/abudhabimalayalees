CREATE TYPE "public"."job_apply_method" AS ENUM('internal', 'email', 'external_url');--> statement-breakpoint
CREATE TYPE "public"."job_experience_level" AS ENUM('entry', 'mid', 'senior', 'executive', 'any');--> statement-breakpoint
CREATE TYPE "public"."job_remote" AS ENUM('onsite', 'hybrid', 'remote');--> statement-breakpoint
CREATE TYPE "public"."job_salary_period" AS ENUM('hour', 'month', 'year');--> statement-breakpoint
CREATE TYPE "public"."job_status" AS ENUM('draft', 'published', 'closed', 'expired');--> statement-breakpoint
CREATE TYPE "public"."job_type" AS ENUM('full_time', 'part_time', 'contract', 'internship', 'freelance', 'other');--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"poster_id" text NOT NULL,
	"title" varchar(200) NOT NULL,
	"company" varchar(200) NOT NULL,
	"area" varchar(120) DEFAULT 'Abu Dhabi' NOT NULL,
	"employment_type" "job_type" DEFAULT 'full_time' NOT NULL,
	"remote_type" "job_remote" DEFAULT 'onsite' NOT NULL,
	"industry" varchar(80),
	"experience_level" "job_experience_level" DEFAULT 'any' NOT NULL,
	"skills" text[],
	"description" text NOT NULL,
	"salary_min" integer,
	"salary_max" integer,
	"salary_currency" varchar(10) DEFAULT 'AED' NOT NULL,
	"salary_period" "job_salary_period" DEFAULT 'month' NOT NULL,
	"salary_visible" boolean DEFAULT false NOT NULL,
	"apply_method" "job_apply_method" DEFAULT 'internal' NOT NULL,
	"apply_email" varchar(255),
	"apply_url" text,
	"status" "job_status" DEFAULT 'published' NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_poster_id_user_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;