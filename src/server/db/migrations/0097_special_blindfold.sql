CREATE TABLE "bookmarks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"job_id" uuid,
	"event_id" uuid,
	"news_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "bookmarks_exactly_one_target" CHECK ((("bookmarks"."job_id" IS NOT NULL)::int + ("bookmarks"."event_id" IS NOT NULL)::int + ("bookmarks"."news_id" IS NOT NULL)::int) = 1)
);
--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_news_id_posts_id_fk" FOREIGN KEY ("news_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bookmarks_user_job_unique" ON "bookmarks" USING btree ("user_id","job_id") WHERE "bookmarks"."job_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "bookmarks_user_event_unique" ON "bookmarks" USING btree ("user_id","event_id") WHERE "bookmarks"."event_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "bookmarks_user_news_unique" ON "bookmarks" USING btree ("user_id","news_id") WHERE "bookmarks"."news_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "bookmarks_user_id_idx" ON "bookmarks" USING btree ("user_id");