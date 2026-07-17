ALTER TABLE "members" ADD COLUMN "profile_handle" varchar(20);--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_profile_handle_unique" UNIQUE("profile_handle");--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_profile_handle_format" CHECK ("members"."profile_handle" ~ '^[a-z0-9_]{3,20}$');