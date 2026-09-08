CREATE TYPE "public"."moq_unit" AS ENUM('pieces', 'kg', 'liters', 'meters', 'boxes', 'pallets', 'tons');--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"name" varchar(200) NOT NULL,
	"sku" varchar(100),
	"description" text,
	"category" varchar(120),
	"unit_price" numeric(10, 2) NOT NULL,
	"currency" varchar(10) DEFAULT 'AED' NOT NULL,
	"min_order_quantity" integer DEFAULT 1 NOT NULL,
	"moq_unit" "moq_unit" DEFAULT 'pieces' NOT NULL,
	"lead_time_days" integer,
	"product_photos" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "products_business_id_is_active_idx" ON "products" USING btree ("business_id","is_active");