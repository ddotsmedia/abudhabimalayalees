ALTER TABLE "llh_registrations" ADD COLUMN "whatsapp_number" varchar(20) NOT NULL;--> statement-breakpoint
ALTER TABLE "llh_registrations" ADD COLUMN "emirates_id_number" varchar(20) NOT NULL;--> statement-breakpoint
ALTER TABLE "llh_registrations" ADD COLUMN "uae_location" varchar(120) NOT NULL;--> statement-breakpoint
ALTER TABLE "llh_registrations" ADD COLUMN "kerala_location" varchar(120) NOT NULL;--> statement-breakpoint
ALTER TABLE "llh_registrations" ADD CONSTRAINT "llh_registrations_emirates_id_number_unique" UNIQUE("emirates_id_number");