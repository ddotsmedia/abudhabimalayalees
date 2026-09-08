CREATE TABLE "search_query_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid,
	"emirate" varchar(60),
	"search_query" text,
	"result_count" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "saved_searches" ADD COLUMN "scope" varchar(30) DEFAULT 'classifieds' NOT NULL;--> statement-breakpoint
ALTER TABLE "search_query_log" ADD CONSTRAINT "search_query_log_category_id_product_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."product_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "search_query_log_category_emirate_idx" ON "search_query_log" USING btree ("category_id","emirate");