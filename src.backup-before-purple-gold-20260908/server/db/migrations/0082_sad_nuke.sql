CREATE TABLE "business_favorites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"business_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_favorites_user_business_unique" UNIQUE("user_id","business_id")
);
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "structured_hours" jsonb;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "amenities" jsonb;--> statement-breakpoint
ALTER TABLE "business_favorites" ADD CONSTRAINT "business_favorites_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_favorites" ADD CONSTRAINT "business_favorites_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "business_favorites_user_id_idx" ON "business_favorites" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "business_favorites_business_id_idx" ON "business_favorites" USING btree ("business_id");