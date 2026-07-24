CREATE TYPE "public"."churn_risk" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
ALTER TYPE "public"."email_campaign_type" ADD VALUE 'reengagement_churn_risk';--> statement-breakpoint
CREATE TABLE "member_view_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"viewed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "job_application_clicks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"job_id" uuid NOT NULL,
	"clicked_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profile_engagement_metrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"profile_views_30d" integer DEFAULT 0 NOT NULL,
	"conversations_started" integer DEFAULT 0 NOT NULL,
	"jobs_applied" integer DEFAULT 0 NOT NULL,
	"classifieds_views" integer DEFAULT 0 NOT NULL,
	"last_login" timestamp,
	"engagement_score" integer DEFAULT 0 NOT NULL,
	"churn_risk" "churn_risk" DEFAULT 'low' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "profile_engagement_metrics_member_id_unique" UNIQUE("member_id")
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "last_login_at" timestamp;--> statement-breakpoint
ALTER TABLE "member_view_log" ADD CONSTRAINT "member_view_log_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_application_clicks" ADD CONSTRAINT "job_application_clicks_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_application_clicks" ADD CONSTRAINT "job_application_clicks_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_engagement_metrics" ADD CONSTRAINT "profile_engagement_metrics_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "member_view_log_member_viewed_idx" ON "member_view_log" USING btree ("member_id","viewed_at");--> statement-breakpoint
CREATE INDEX "job_application_clicks_member_clicked_idx" ON "job_application_clicks" USING btree ("member_id","clicked_at");