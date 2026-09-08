CREATE TABLE "adm_group_registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" varchar(200) NOT NULL,
	"whatsapp_number" varchar(20) NOT NULL,
	"uae_location" varchar(120) NOT NULL,
	"kerala_location" varchar(120) NOT NULL,
	"profession" varchar(150) NOT NULL,
	"status" "llh_status" DEFAULT 'pending' NOT NULL,
	"submitted_at" timestamp DEFAULT now() NOT NULL
);
