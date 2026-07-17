CREATE TYPE "public"."badge_type" AS ENUM('email', 'phone', 'linkedin', 'license', 'business');--> statement-breakpoint
CREATE TYPE "public"."verified_by_method" AS ENUM('auto', 'admin');--> statement-breakpoint
CREATE TABLE "verification_badges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text,
	"business_id" uuid,
	"badge_type" "badge_type" NOT NULL,
	"verified_at" timestamp DEFAULT now() NOT NULL,
	"verified_by_method" "verified_by_method" NOT NULL,
	"expires_at" timestamp,
	CONSTRAINT "verification_badges_exactly_one_target" CHECK ((("verification_badges"."user_id" IS NOT NULL)::int + ("verification_badges"."business_id" IS NOT NULL)::int) = 1)
);
--> statement-breakpoint
ALTER TABLE "verification_badges" ADD CONSTRAINT "verification_badges_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_badges" ADD CONSTRAINT "verification_badges_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "verification_badges_user_badge_unique" ON "verification_badges" USING btree ("user_id","badge_type") WHERE "verification_badges"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "verification_badges_business_badge_unique" ON "verification_badges" USING btree ("business_id","badge_type") WHERE "verification_badges"."business_id" IS NOT NULL;