CREATE TYPE "public"."llh_gender" AS ENUM('male', 'female', 'other');--> statement-breakpoint
CREATE TYPE "public"."llh_status" AS ENUM('pending', 'contacted', 'completed');--> statement-breakpoint
CREATE TABLE "llh_registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" varchar(200) NOT NULL,
	"emirates_id" varchar(40) NOT NULL,
	"phone" varchar(40) NOT NULL,
	"email" varchar(255),
	"date_of_birth" date,
	"gender" "llh_gender",
	"area" varchar(120),
	"notes" text,
	"status" "llh_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
