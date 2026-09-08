ALTER TABLE "businesses" ADD COLUMN "bulk_order_capable" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "bulk_order_min_quantity" integer;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "bulk_order_discount_tiers" jsonb DEFAULT '[]'::jsonb NOT NULL;