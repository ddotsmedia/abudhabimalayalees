CREATE TABLE "search_analytics_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" varchar(20) NOT NULL,
	"search_query" text,
	"result_count" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "search_analytics_log_entity_created_idx" ON "search_analytics_log" USING btree ("entity_type","created_at");--> statement-breakpoint
CREATE INDEX "search_analytics_log_result_count_idx" ON "search_analytics_log" USING btree ("result_count");