ALTER TYPE "public"."email_campaign_type" ADD VALUE 'profile_strength_50';--> statement-breakpoint
ALTER TYPE "public"."email_campaign_type" ADD VALUE 'profile_strength_75';--> statement-breakpoint
ALTER TYPE "public"."email_campaign_type" ADD VALUE 'profile_strength_90';--> statement-breakpoint
CREATE TABLE "profile_strength_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"score" integer NOT NULL,
	"breakdown" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "education" text;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "experience" text;--> statement-breakpoint
ALTER TABLE "profile_strength_log" ADD CONSTRAINT "profile_strength_log_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profile_strength_log_member_created_idx" ON "profile_strength_log" USING btree ("member_id","created_at");