ALTER TYPE "public"."classified_category" ADD VALUE 'rooms';--> statement-breakpoint
CREATE TABLE "member_offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_name" varchar(160) NOT NULL,
	"offer" varchar(200) NOT NULL,
	"details" varchar(1000),
	"area" varchar(120) NOT NULL,
	"phone" varchar(30),
	"website" text,
	"valid_until" date,
	"is_published" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "adm_group_registrations" ADD COLUMN "card_code" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
CREATE INDEX "member_offers_published_idx" ON "member_offers" USING btree ("is_published","created_at");--> statement-breakpoint
ALTER TABLE "adm_group_registrations" ADD CONSTRAINT "adm_group_registrations_card_code_unique" UNIQUE("card_code");