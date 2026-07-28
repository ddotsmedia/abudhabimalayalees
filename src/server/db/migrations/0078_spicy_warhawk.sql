CREATE TABLE "career_suggestions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"current_role" varchar(255),
	"suggested_roles" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"skill_gaps" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"action_plan" text,
	"generated_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "career_suggestions_member_id_unique" UNIQUE("member_id")
);
--> statement-breakpoint
ALTER TABLE "career_suggestions" ADD CONSTRAINT "career_suggestions_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;