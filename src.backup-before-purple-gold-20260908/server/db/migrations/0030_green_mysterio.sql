CREATE TYPE "public"."social_platform" AS ENUM('instagram', 'facebook', 'tiktok', 'linkedin', 'twitter', 'youtube');--> statement-breakpoint
CREATE TABLE "social_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid,
	"business_id" uuid,
	"platform" "social_platform" NOT NULL,
	"profile_url" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "social_links_exactly_one_target" CHECK ((("social_links"."member_id" IS NOT NULL)::int + ("social_links"."business_id" IS NOT NULL)::int) = 1)
);
--> statement-breakpoint
ALTER TABLE "social_links" ADD CONSTRAINT "social_links_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_links" ADD CONSTRAINT "social_links_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "social_links_member_platform_unique" ON "social_links" USING btree ("member_id","platform") WHERE "social_links"."member_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "social_links_business_platform_unique" ON "social_links" USING btree ("business_id","platform") WHERE "social_links"."business_id" IS NOT NULL;