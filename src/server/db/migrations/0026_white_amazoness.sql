CREATE TYPE "public"."compliance_check_type" AS ENUM('pii_protection', 'contact_accuracy', 'license_current', 'business_hours');--> statement-breakpoint
CREATE TYPE "public"."compliance_status" AS ENUM('pass', 'fail');--> statement-breakpoint
CREATE TABLE "compliance_audits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid,
	"business_id" uuid,
	"compliance_check_type" "compliance_check_type" NOT NULL,
	"status" "compliance_status" NOT NULL,
	"last_checked_at" timestamp DEFAULT now() NOT NULL,
	"next_check_at" timestamp NOT NULL,
	CONSTRAINT "compliance_audits_exactly_one_target" CHECK ((("compliance_audits"."member_id" IS NOT NULL)::int + ("compliance_audits"."business_id" IS NOT NULL)::int) = 1)
);
--> statement-breakpoint
CREATE TABLE "user_compliance_status" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"has_agreed_to_privacy_policy" boolean DEFAULT false NOT NULL,
	"has_agreed_to_data_processing" boolean DEFAULT false NOT NULL,
	"agreed_at" timestamp,
	CONSTRAINT "user_compliance_status_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "business_hours" text;--> statement-breakpoint
ALTER TABLE "compliance_audits" ADD CONSTRAINT "compliance_audits_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compliance_audits" ADD CONSTRAINT "compliance_audits_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_compliance_status" ADD CONSTRAINT "user_compliance_status_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "compliance_audits_member_check_unique" ON "compliance_audits" USING btree ("member_id","compliance_check_type") WHERE "compliance_audits"."member_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "compliance_audits_business_check_unique" ON "compliance_audits" USING btree ("business_id","compliance_check_type") WHERE "compliance_audits"."business_id" IS NOT NULL;