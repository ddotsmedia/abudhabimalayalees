CREATE TYPE "public"."profile_import_status" AS ENUM('pending', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."reference_request_status" AS ENUM('pending', 'submitted', 'expired');--> statement-breakpoint
CREATE TYPE "public"."trust_tier" AS ENUM('Newcomer', 'Active', 'Trusted', 'Established', 'Ambassador');--> statement-breakpoint
ALTER TYPE "public"."identity_verification_status" ADD VALUE 'expired';--> statement-breakpoint
CREATE TABLE "profile_imports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"platform" varchar(50) NOT NULL,
	"import_url" text NOT NULL,
	"imported_data" jsonb,
	"status" "profile_import_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "profile_imports_member_platform_unique" UNIQUE("member_id","platform")
);
--> statement-breakpoint
CREATE TABLE "reference_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"referee_email" varchar(255) NOT NULL,
	"referee_name" varchar(255),
	"status" "reference_request_status" DEFAULT 'pending' NOT NULL,
	"token" varchar(255) NOT NULL,
	"submitted_by" uuid,
	"submitted_at" timestamp,
	"reference_text" text,
	"rating" numeric(2, 1),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp DEFAULT (now() + interval '30 days') NOT NULL,
	CONSTRAINT "reference_requests_token_unique" UNIQUE("token"),
	CONSTRAINT "reference_requests_member_referee_unique" UNIQUE("member_id","referee_email"),
	CONSTRAINT "reference_requests_rating_range" CHECK ("reference_requests"."rating" is null or ("reference_requests"."rating" >= 1 and "reference_requests"."rating" <= 5))
);
--> statement-breakpoint
CREATE TABLE "profile_trust_scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"base_score" integer DEFAULT 0 NOT NULL,
	"verification_level_bonus" integer DEFAULT 0 NOT NULL,
	"endorsement_bonus" integer DEFAULT 0 NOT NULL,
	"reference_bonus" integer DEFAULT 0 NOT NULL,
	"activity_bonus" integer DEFAULT 0 NOT NULL,
	"engagement_bonus" integer DEFAULT 0 NOT NULL,
	"final_score" integer DEFAULT 0 NOT NULL,
	"tier" "trust_tier" DEFAULT 'Newcomer' NOT NULL,
	"last_updated" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "profile_trust_scores_member_id_unique" UNIQUE("member_id")
);
--> statement-breakpoint
ALTER TABLE "verification_requests" ADD COLUMN "expires_at" timestamp;--> statement-breakpoint
ALTER TABLE "profile_imports" ADD CONSTRAINT "profile_imports_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reference_requests" ADD CONSTRAINT "reference_requests_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reference_requests" ADD CONSTRAINT "reference_requests_submitted_by_members_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_trust_scores" ADD CONSTRAINT "profile_trust_scores_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profile_imports_member_id_idx" ON "profile_imports" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "profile_imports_created_at_idx" ON "profile_imports" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "reference_requests_member_id_idx" ON "reference_requests" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "reference_requests_status_idx" ON "reference_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "reference_requests_expires_at_idx" ON "reference_requests" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "profile_trust_scores_last_updated_idx" ON "profile_trust_scores" USING btree ("last_updated");--> statement-breakpoint
CREATE INDEX "profile_trust_scores_final_score_idx" ON "profile_trust_scores" USING btree ("final_score");--> statement-breakpoint
CREATE INDEX "verification_requests_created_at_idx" ON "verification_requests" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "verification_requests_expires_at_idx" ON "verification_requests" USING btree ("expires_at");