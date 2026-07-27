CREATE TYPE "public"."feed_item_type" AS ENUM('job', 'business', 'event', 'post', 'classified', 'announcement');--> statement-breakpoint
CREATE TABLE "feed_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"item_type" "feed_item_type" NOT NULL,
	"item_id" varchar(255) NOT NULL,
	"relevance_score" numeric(5, 2) NOT NULL,
	"reason" varchar(500),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"seen_at" timestamp,
	CONSTRAINT "feed_items_member_type_item_unique" UNIQUE("member_id","item_type","item_id")
);
--> statement-breakpoint
ALTER TABLE "feed_items" ADD CONSTRAINT "feed_items_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feed_items_member_id_idx" ON "feed_items" USING btree ("member_id");