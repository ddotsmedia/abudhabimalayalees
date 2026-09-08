CREATE TABLE "profile_ai_suggestions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"suggestions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"model" varchar(100),
	"generated_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "profile_ai_suggestions_member_id_unique" UNIQUE("member_id")
);
--> statement-breakpoint
ALTER TABLE "profile_ai_suggestions" ADD CONSTRAINT "profile_ai_suggestions_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;