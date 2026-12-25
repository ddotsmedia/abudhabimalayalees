CREATE TABLE "partner_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_name" varchar(160) NOT NULL,
	"business_type" varchar(120) NOT NULL,
	"area" varchar(120) NOT NULL,
	"contact_person" varchar(160) NOT NULL,
	"phone" varchar(30) NOT NULL,
	"email" varchar(200),
	"website" text,
	"program" varchar(10) NOT NULL,
	"offer" varchar(200) NOT NULL,
	"details" varchar(900),
	"status" varchar(10) DEFAULT 'pending' NOT NULL,
	"offer_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "partner_requests" ADD CONSTRAINT "partner_requests_offer_id_member_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."member_offers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "partner_requests_status_idx" ON "partner_requests" USING btree ("status","created_at");