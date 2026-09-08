CREATE TYPE "public"."profession_category" AS ENUM('job_seeker', 'freelancer', 'business', 'educator', 'recruiter', 'other');--> statement-breakpoint
CREATE TABLE "professions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"description" text,
	"icon" text,
	"category" "profession_category" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "profession_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "professions_name_category_unique" ON "professions" USING btree ("name","category");--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_profession_id_professions_id_fk" FOREIGN KEY ("profession_id") REFERENCES "public"."professions"("id") ON DELETE set null ON UPDATE no action;