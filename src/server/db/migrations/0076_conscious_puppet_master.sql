CREATE TYPE "public"."recommendation_type" AS ENUM('job', 'business', 'connection', 'event');--> statement-breakpoint
CREATE TABLE "recommendations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"type" "recommendation_type" NOT NULL,
	"target_id" varchar(255) NOT NULL,
	"score" numeric(5, 2) NOT NULL,
	"reason" text,
	"seen" boolean DEFAULT false NOT NULL,
	"dismissed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "recommendations_member_type_target_unique" UNIQUE("member_id","type","target_id")
);
--> statement-breakpoint
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recommendations_member_id_idx" ON "recommendations" USING btree ("member_id");