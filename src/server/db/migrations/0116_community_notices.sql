CREATE TABLE "community_notices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" varchar(20) NOT NULL,
	"title" varchar(160) NOT NULL,
	"details" varchar(1500) NOT NULL,
	"owner_id" text,
	"status" varchar(10) DEFAULT 'pending' NOT NULL,
	"note" varchar(400),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "community_notices" ADD CONSTRAINT "community_notices_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "community_notices_status_idx" ON "community_notices" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "community_notices_owner_idx" ON "community_notices" USING btree ("owner_id");