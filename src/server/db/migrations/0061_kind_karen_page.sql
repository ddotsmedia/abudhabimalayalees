CREATE TYPE "public"."inquiry_source" AS ENUM('business_page', 'product_page', 'search');--> statement-breakpoint
CREATE TABLE "inquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"product_id" uuid,
	"member_id" uuid,
	"name" varchar(200) NOT NULL,
	"email" varchar(120) NOT NULL,
	"phone" varchar(40) NOT NULL,
	"company" varchar(200),
	"message" text NOT NULL,
	"source" "inquiry_source" DEFAULT 'business_page' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "inquiries_business_id_created_at_idx" ON "inquiries" USING btree ("business_id","created_at");--> statement-breakpoint
CREATE INDEX "inquiries_product_id_idx" ON "inquiries" USING btree ("product_id");