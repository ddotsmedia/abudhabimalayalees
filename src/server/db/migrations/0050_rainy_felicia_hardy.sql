CREATE TABLE "certifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"name" varchar(200) NOT NULL,
	"issuer" varchar(200),
	"logo_url" text,
	"expiry_date" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "founded_year" integer;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "employee_count" integer;--> statement-breakpoint
ALTER TABLE "certifications" ADD CONSTRAINT "certifications_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "certifications_business_id_idx" ON "certifications" USING btree ("business_id");