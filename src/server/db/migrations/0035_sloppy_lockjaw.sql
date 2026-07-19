CREATE TABLE "seller_performance" (
	"seller_id" text PRIMARY KEY NOT NULL,
	"avg_rating" real DEFAULT 0 NOT NULL,
	"total_ratings" integer DEFAULT 0 NOT NULL,
	"completion_rate" real DEFAULT 0 NOT NULL,
	"total_sales" integer DEFAULT 0 NOT NULL,
	"repeat_buyer_count" integer DEFAULT 0 NOT NULL,
	"response_time_hours" real,
	"score" real DEFAULT 0 NOT NULL,
	"is_trusted" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "seller_performance" ADD CONSTRAINT "seller_performance_seller_id_user_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;