ALTER TYPE "public"."notification_type" ADD VALUE 'review';--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "last_active_at" timestamp;--> statement-breakpoint
ALTER TABLE "conversations" ADD COLUMN "typing_user_id" text;--> statement-breakpoint
ALTER TABLE "conversations" ADD COLUMN "typing_until" timestamp;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD COLUMN "review" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_typing_user_id_user_id_fk" FOREIGN KEY ("typing_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;