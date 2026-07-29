CREATE TYPE "public"."achievement_type" AS ENUM('profile_complete', 'first_job_application', 'first_endorsement', 'first_connection', 'connections_100', 'verification_level_2', 'verification_level_3', 'trust_score_50', 'trust_score_75', 'trust_score_100', 'event_attended', 'business_listed');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('endorsement', 'profile_view', 'recommendation', 'message', 'job_match', 'event', 'achievement');--> statement-breakpoint
CREATE TABLE "profile_views" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"viewer_member_id" uuid,
	"viewed_member_id" uuid NOT NULL,
	"viewed_at" timestamp DEFAULT now() NOT NULL,
	"viewer_name" varchar(255),
	"viewer_occupation" varchar(255),
	"viewer_photo_url" text,
	"viewer_verification_level" integer
);
--> statement-breakpoint
CREATE TABLE "skill_endorsements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"endorser_member_id" uuid NOT NULL,
	"endorsed_member_id" uuid NOT NULL,
	"skill" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "skill_endorsements_no_self_endorse" CHECK ("skill_endorsements"."endorser_member_id" != "skill_endorsements"."endorsed_member_id")
);
--> statement-breakpoint
CREATE TABLE "achievement_milestones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"type" "achievement_type" NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"icon" varchar(50),
	"achievement_date" timestamp NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "achievement_milestones_member_type_unique" UNIQUE("member_id","type")
);
--> statement-breakpoint
CREATE TABLE "notification_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"endorsement" boolean DEFAULT true NOT NULL,
	"profile_view" boolean DEFAULT true NOT NULL,
	"recommendation" boolean DEFAULT false NOT NULL,
	"message" boolean DEFAULT true NOT NULL,
	"job_match" boolean DEFAULT true NOT NULL,
	"event" boolean DEFAULT true NOT NULL,
	"achievement" boolean DEFAULT true NOT NULL,
	"daily_digest" boolean DEFAULT false NOT NULL,
	"weekly_digest" boolean DEFAULT false NOT NULL,
	"quiet_hours_start" time,
	"quiet_hours_end" time,
	"timezone" varchar(50) DEFAULT 'Asia/Dubai' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "notification_preferences_member_id_unique" UNIQUE("member_id")
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"type" "notification_type" NOT NULL,
	"actor_id" uuid,
	"actor_name" varchar(255),
	"title" varchar(255) NOT NULL,
	"content" text,
	"link" text,
	"read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_viewer_member_id_members_id_fk" FOREIGN KEY ("viewer_member_id") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_viewed_member_id_members_id_fk" FOREIGN KEY ("viewed_member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skill_endorsements" ADD CONSTRAINT "skill_endorsements_endorser_member_id_members_id_fk" FOREIGN KEY ("endorser_member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skill_endorsements" ADD CONSTRAINT "skill_endorsements_endorsed_member_id_members_id_fk" FOREIGN KEY ("endorsed_member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "achievement_milestones" ADD CONSTRAINT "achievement_milestones_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_actor_id_members_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profile_views_viewer_member_id_idx" ON "profile_views" USING btree ("viewer_member_id");--> statement-breakpoint
CREATE INDEX "profile_views_viewed_member_id_idx" ON "profile_views" USING btree ("viewed_member_id");--> statement-breakpoint
CREATE INDEX "profile_views_viewed_at_idx" ON "profile_views" USING btree ("viewed_at");--> statement-breakpoint
CREATE INDEX "profile_views_viewed_member_viewed_at_idx" ON "profile_views" USING btree ("viewed_member_id","viewed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "skill_endorsements_endorser_endorsed_skill_unique" ON "skill_endorsements" USING btree ("endorser_member_id","endorsed_member_id","skill") WHERE "skill_endorsements"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "skill_endorsements_endorsed_member_created_idx" ON "skill_endorsements" USING btree ("endorsed_member_id","created_at");--> statement-breakpoint
CREATE INDEX "skill_endorsements_endorser_member_id_idx" ON "skill_endorsements" USING btree ("endorser_member_id");--> statement-breakpoint
CREATE INDEX "achievement_milestones_member_id_idx" ON "achievement_milestones" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "achievement_milestones_created_at_idx" ON "achievement_milestones" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "achievement_milestones_is_featured_idx" ON "achievement_milestones" USING btree ("is_featured");--> statement-breakpoint
CREATE INDEX "notifications_member_id_idx" ON "notifications" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "notifications_type_idx" ON "notifications" USING btree ("type");--> statement-breakpoint
CREATE INDEX "notifications_read_idx" ON "notifications" USING btree ("read");--> statement-breakpoint
CREATE INDEX "notifications_created_at_idx" ON "notifications" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "notifications_member_read_created_idx" ON "notifications" USING btree ("member_id","read","created_at");