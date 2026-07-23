CREATE TYPE "public"."gmb_sync_status" AS ENUM('not_connected', 'connected', 'sync_failed');--> statement-breakpoint
CREATE TABLE "business_google_profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"gmb_location_id" text,
	"access_token_ciphertext" text,
	"refresh_token_ciphertext" text,
	"encryption_key_id" text,
	"token_expires_at" timestamp,
	"connected_at" timestamp,
	"last_synced_at" timestamp,
	"sync_status" "gmb_sync_status" DEFAULT 'not_connected' NOT NULL,
	"last_sync_error" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_google_profile_business_id_unique" UNIQUE("business_id")
);
--> statement-breakpoint
ALTER TABLE "business_google_profile" ADD CONSTRAINT "business_google_profile_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;