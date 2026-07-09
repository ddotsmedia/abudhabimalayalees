CREATE TYPE "public"."business_category" AS ENUM('restaurant', 'grocery', 'medical', 'travel', 'catering', 'typing', 'salon', 'retail', 'services', 'education', 'realestate', 'automotive', 'finance', 'other');--> statement-breakpoint
CREATE TYPE "public"."business_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "businesses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text,
	"name" varchar(200) NOT NULL,
	"category" "business_category" DEFAULT 'other' NOT NULL,
	"description" text,
	"logo_url" text,
	"phone" varchar(40),
	"whatsapp" varchar(40),
	"email" varchar(120),
	"website" varchar(200),
	"area" varchar(120),
	"address" text,
	"emirate" varchar(60) DEFAULT 'Abu Dhabi' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"status" "business_status" DEFAULT 'published' NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;