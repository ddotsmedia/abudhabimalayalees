ALTER TYPE "public"."event_category" ADD VALUE 'networking' BEFORE 'other';--> statement-breakpoint
CREATE TABLE "network_blocks" (
	"user_id" text NOT NULL,
	"blocked_id" text NOT NULL,
	CONSTRAINT "network_blocks_user_id_blocked_id_pk" PRIMARY KEY("user_id","blocked_id")
);
--> statement-breakpoint
CREATE TABLE "network_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"kind" varchar(14) NOT NULL,
	"parent_id" uuid,
	"profile_id" uuid,
	"text" varchar(500) NOT NULL,
	"status" varchar(10) DEFAULT 'pending' NOT NULL,
	"note" varchar(400),
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "network_posts_one_recommendation" UNIQUE("user_id","profile_id")
);
--> statement-breakpoint
CREATE TABLE "network_rsvps" (
	"event_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	CONSTRAINT "network_rsvps_event_id_user_id_pk" PRIMARY KEY("event_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "network_views" (
	"profile_id" uuid NOT NULL,
	"viewer_id" text NOT NULL,
	"day" date DEFAULT now() NOT NULL,
	CONSTRAINT "network_views_profile_id_viewer_id_day_pk" PRIMARY KEY("profile_id","viewer_id","day")
);
--> statement-breakpoint
ALTER TABLE "network_connections" ADD COLUMN "purpose" varchar(10) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "weekly_email" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "cv" varchar(120);--> statement-breakpoint
ALTER TABLE "network_blocks" ADD CONSTRAINT "network_blocks_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_blocks" ADD CONSTRAINT "network_blocks_blocked_id_user_id_fk" FOREIGN KEY ("blocked_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_posts" ADD CONSTRAINT "network_posts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_posts" ADD CONSTRAINT "network_posts_parent_id_network_posts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."network_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_posts" ADD CONSTRAINT "network_posts_profile_id_network_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."network_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_rsvps" ADD CONSTRAINT "network_rsvps_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_rsvps" ADD CONSTRAINT "network_rsvps_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_views" ADD CONSTRAINT "network_views_profile_id_network_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."network_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_views" ADD CONSTRAINT "network_views_viewer_id_user_id_fk" FOREIGN KEY ("viewer_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "network_posts_status_idx" ON "network_posts" USING btree ("status","created_at");