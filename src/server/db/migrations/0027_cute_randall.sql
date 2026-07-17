CREATE TYPE "public"."document_vault_type" AS ENUM('license', 'certificate', 'registration', 'other');--> statement-breakpoint
CREATE TABLE "document_vault" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid,
	"business_id" uuid,
	"document_type" "document_vault_type" NOT NULL,
	"file_url" text NOT NULL,
	"file_hash" text NOT NULL,
	"encryption_key_id" text NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp,
	"access_log" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "document_vault_exactly_one_target" CHECK ((("document_vault"."member_id" IS NOT NULL)::int + ("document_vault"."business_id" IS NOT NULL)::int) = 1)
);
--> statement-breakpoint
ALTER TABLE "document_vault" ADD CONSTRAINT "document_vault_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_vault" ADD CONSTRAINT "document_vault_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;