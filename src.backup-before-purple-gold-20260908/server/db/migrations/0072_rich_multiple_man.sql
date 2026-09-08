CREATE TYPE "public"."communication_style" AS ENUM('direct', 'diplomatic', 'analytical', 'expressive');--> statement-breakpoint
CREATE TYPE "public"."work_style" AS ENUM('leader', 'collaborator', 'innovator', 'analyst', 'supporter');--> statement-breakpoint
CREATE TABLE "personality_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"work_style" "work_style" NOT NULL,
	"communication_style" "communication_style" NOT NULL,
	"values" jsonb NOT NULL,
	"strengths" jsonb NOT NULL,
	"quiz_answers" jsonb NOT NULL,
	"completed_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "personality_profiles_member_id_unique" UNIQUE("member_id")
);
--> statement-breakpoint
ALTER TABLE "personality_profiles" ADD CONSTRAINT "personality_profiles_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;