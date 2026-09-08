CREATE TYPE "public"."featured_type" AS ENUM('directory_homepage', 'category_page', 'search_results');--> statement-breakpoint
CREATE TABLE "featured_businesses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"featured_type" "featured_type" NOT NULL,
	"category_id" uuid,
	"start_date" timestamp NOT NULL,
	"end_date" timestamp NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "featured_businesses" ADD CONSTRAINT "featured_businesses_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "featured_businesses" ADD CONSTRAINT "featured_businesses_category_id_product_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."product_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "featured_businesses_type_active_idx" ON "featured_businesses" USING btree ("featured_type","is_active");--> statement-breakpoint
CREATE INDEX "featured_businesses_category_id_idx" ON "featured_businesses" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "featured_businesses_business_id_idx" ON "featured_businesses" USING btree ("business_id");