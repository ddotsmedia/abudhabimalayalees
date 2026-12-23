ALTER TABLE "llh_registrations" ADD COLUMN "group_registration_id" uuid;--> statement-breakpoint
ALTER TABLE "adm_group_registrations" ADD COLUMN "member_no" serial NOT NULL;--> statement-breakpoint
-- Existing members get their numbers in the order they registered.
UPDATE "adm_group_registrations" g SET "member_no" = o.n FROM (SELECT "id", row_number() OVER (ORDER BY "submitted_at", "id") AS n FROM "adm_group_registrations") o WHERE g."id" = o."id";--> statement-breakpoint
ALTER TABLE "llh_registrations" ADD CONSTRAINT "llh_registrations_group_registration_id_adm_group_registrations_id_fk" FOREIGN KEY ("group_registration_id") REFERENCES "public"."adm_group_registrations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adm_group_registrations" ADD CONSTRAINT "adm_group_registrations_member_no_unique" UNIQUE("member_no");