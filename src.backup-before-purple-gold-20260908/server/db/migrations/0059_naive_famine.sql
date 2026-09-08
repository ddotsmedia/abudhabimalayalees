ALTER TABLE "businesses" ADD COLUMN "company_description" text;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "company_mission" text;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "company_vision" text;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "company_values" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "about_history" text;