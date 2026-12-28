CREATE TABLE "network_connections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"from_user_id" text NOT NULL,
	"to_user_id" text NOT NULL,
	"status" varchar(10) DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "network_connections_pair" UNIQUE("from_user_id","to_user_id")
);
--> statement-breakpoint
CREATE TABLE "network_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"reporter_id" text NOT NULL,
	"reason" varchar(300) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "network_reports_once" UNIQUE("profile_id","reporter_id")
);
--> statement-breakpoint
CREATE TABLE "network_saves" (
	"user_id" text NOT NULL,
	"profile_id" uuid NOT NULL,
	CONSTRAINT "network_saves_user_id_profile_id_pk" PRIMARY KEY("user_id","profile_id")
);
--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "about" varchar(600) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "work" varchar(800) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "education" varchar(300) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "languages" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "district" varchar(30) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "whatsapp" varchar(16);--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "photo" varchar(120);--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "help_interview" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "help_referral" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "help_business" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "help_newcomer" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "network_profiles" ADD COLUMN "help_visa" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "network_connections" ADD CONSTRAINT "network_connections_from_user_id_user_id_fk" FOREIGN KEY ("from_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_connections" ADD CONSTRAINT "network_connections_to_user_id_user_id_fk" FOREIGN KEY ("to_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_reports" ADD CONSTRAINT "network_reports_profile_id_network_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."network_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_reports" ADD CONSTRAINT "network_reports_reporter_id_user_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_saves" ADD CONSTRAINT "network_saves_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "network_saves" ADD CONSTRAINT "network_saves_profile_id_network_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."network_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "network_connections_to_idx" ON "network_connections" USING btree ("to_user_id");--> statement-breakpoint
ALTER TABLE "network_profiles" ADD CONSTRAINT "network_profiles_whatsapp_unique" UNIQUE("whatsapp");