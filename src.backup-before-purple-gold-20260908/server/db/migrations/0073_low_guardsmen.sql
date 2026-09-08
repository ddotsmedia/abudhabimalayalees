CREATE TYPE "public"."timeline_entry_type" AS ENUM('job', 'education', 'certification', 'award', 'volunteer');--> statement-breakpoint
CREATE TABLE "career_timeline" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"company" varchar(200),
	"location" varchar(200),
	"start_date" date NOT NULL,
	"end_date" date,
	"is_current" boolean DEFAULT false NOT NULL,
	"description" text,
	"type" timeline_entry_type NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "career_timeline_end_date_required" CHECK ("career_timeline"."is_current" = true OR "career_timeline"."end_date" IS NOT NULL),
	CONSTRAINT "career_timeline_end_date_after_start" CHECK ("career_timeline"."end_date" IS NULL OR "career_timeline"."end_date" >= "career_timeline"."start_date")
);
--> statement-breakpoint
ALTER TABLE "career_timeline" ADD CONSTRAINT "career_timeline_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "career_timeline_member_id_start_date_idx" ON "career_timeline" USING btree ("member_id","start_date");