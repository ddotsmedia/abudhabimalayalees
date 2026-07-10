CREATE TYPE "public"."classified_category" AS ENUM('for-sale', 'wanted', 'rent', 'services', 'other');--> statement-breakpoint
CREATE TYPE "public"."classified_status" AS ENUM('active', 'expired', 'sold');--> statement-breakpoint
CREATE TABLE "classifieds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"poster_id" text NOT NULL,
	"title" varchar(200) NOT NULL,
	"category" "classified_category" DEFAULT 'other' NOT NULL,
	"price" integer,
	"description" text NOT NULL,
	"uae_area" "uae_area" NOT NULL,
	"photo_urls" text[],
	"contact_phone" varchar(30) NOT NULL,
	"status" "classified_status" DEFAULT 'active' NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "classifieds" ADD CONSTRAINT "classifieds_poster_id_user_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;