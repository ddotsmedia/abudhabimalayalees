CREATE TABLE "network_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"display_name" varchar(80) NOT NULL,
	"job_title" varchar(100) NOT NULL,
	"industry" varchar(40) NOT NULL,
	"area" varchar(40) NOT NULL,
	"skills" varchar(300) DEFAULT '' NOT NULL,
	"experience" varchar(20) NOT NULL,
	"looking_for_work" boolean DEFAULT false NOT NULL,
	"hiring" boolean DEFAULT false NOT NULL,
	"help_cv" boolean DEFAULT false NOT NULL,
	"help_mentoring" boolean DEFAULT false NOT NULL,
	"help_career" boolean DEFAULT false NOT NULL,
	"visible" boolean DEFAULT false NOT NULL,
	"status" varchar(10) DEFAULT 'pending' NOT NULL,
	"note" varchar(400),
	"approved_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "network_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "network_profiles" ADD CONSTRAINT "network_profiles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "network_profiles_status_idx" ON "network_profiles" USING btree ("status","updated_at");