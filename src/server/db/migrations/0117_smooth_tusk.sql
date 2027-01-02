CREATE TABLE "card_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"card_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"answer" varchar(300),
	"consent_at" timestamp DEFAULT now() NOT NULL,
	"status" varchar(10) DEFAULT 'pending' NOT NULL,
	"note" varchar(300),
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "card_applications_once" UNIQUE("card_id","member_id")
);
--> statement-breakpoint
CREATE TABLE "privilege_cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company" varchar(160) NOT NULL,
	"benefit" varchar(200) NOT NULL,
	"details" varchar(1000),
	"question" varchar(200),
	"last_date" date,
	"is_published" boolean DEFAULT false NOT NULL,
	"opened_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "card_applications" ADD CONSTRAINT "card_applications_card_id_privilege_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."privilege_cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "card_applications" ADD CONSTRAINT "card_applications_member_id_adm_group_registrations_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."adm_group_registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "card_applications_member_idx" ON "card_applications" USING btree ("member_id");