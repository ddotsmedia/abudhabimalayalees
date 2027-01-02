CREATE TYPE "public"."appointment_mode" AS ENUM('clinic', 'video');--> statement-breakpoint
CREATE TYPE "public"."appointment_status" AS ENUM('new', 'confirmed', 'declined', 'done');--> statement-breakpoint
CREATE TYPE "public"."doctor_title" AS ENUM('gp', 'specialist', 'consultant');--> statement-breakpoint
CREATE TYPE "public"."healthcare_facility_type" AS ENUM('hospital', 'clinic', 'pharmacy', 'lab');--> statement-breakpoint
CREATE TYPE "public"."healthcare_review_status" AS ENUM('pending', 'approved');--> statement-breakpoint
CREATE TYPE "public"."healthcare_review_target" AS ENUM('doctor', 'facility');--> statement-breakpoint
CREATE TYPE "public"."healthcare_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "appointment_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"doctor_id" uuid,
	"facility_id" uuid,
	"mode" "appointment_mode" DEFAULT 'clinic' NOT NULL,
	"preferred_date" date,
	"preferred_slot" varchar(40),
	"patient_name" varchar(255) NOT NULL,
	"patient_phone" varchar(30) NOT NULL,
	"patient_email" varchar(255),
	"note" text,
	"status" "appointment_status" DEFAULT 'new' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "appointment_requests_target_chk" CHECK ("appointment_requests"."doctor_id" is not null or "appointment_requests"."facility_id" is not null)
);
--> statement-breakpoint
CREATE TABLE "doctor_facilities" (
	"doctor_id" uuid NOT NULL,
	"facility_id" uuid NOT NULL,
	"schedule" jsonb,
	CONSTRAINT "doctor_facilities_doctor_id_facility_id_pk" PRIMARY KEY("doctor_id","facility_id")
);
--> statement-breakpoint
CREATE TABLE "doctors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(160) NOT NULL,
	"name" varchar(255) NOT NULL,
	"photo" text,
	"gender" varchar(10),
	"title" "doctor_title" DEFAULT 'gp' NOT NULL,
	"specialty_id" uuid,
	"sub_specialties" text[],
	"qualifications" text,
	"years_exp" integer,
	"languages" text[],
	"doh_licence_no" varchar(60),
	"doh_licence_expiry" date,
	"verified_at" timestamp,
	"verified_by_admin_id" text,
	"video_consult" boolean DEFAULT false NOT NULL,
	"home_visit" boolean DEFAULT false NOT NULL,
	"fee_from" integer,
	"about" text,
	"status" "healthcare_status" DEFAULT 'draft' NOT NULL,
	"user_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "doctors_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "healthcare_facilities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(160) NOT NULL,
	"type" "healthcare_facility_type" NOT NULL,
	"name" varchar(255) NOT NULL,
	"area" varchar(120),
	"address" text,
	"latitude" double precision,
	"longitude" double precision,
	"phone" varchar(30),
	"whatsapp" varchar(30),
	"emergency_24h" boolean DEFAULT false NOT NULL,
	"services" text[],
	"insurers" text[],
	"hours" jsonb,
	"doh_licence_no" varchar(60),
	"verified_at" timestamp,
	"verified_by_admin_id" text,
	"owner_user_id" text,
	"status" "healthcare_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "healthcare_facilities_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "healthcare_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"target_type" "healthcare_review_target" NOT NULL,
	"target_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"rating_overall" smallint NOT NULL,
	"rating_clarity" smallint,
	"rating_wait" smallint,
	"rating_staff" smallint,
	"rating_value" smallint,
	"text" text,
	"status" "healthcare_review_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "healthcare_reviews_rating_chk" CHECK ("healthcare_reviews"."rating_overall" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "insurers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(80) NOT NULL,
	"name" varchar(120) NOT NULL,
	CONSTRAINT "insurers_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "specialties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(80) NOT NULL,
	"name" varchar(120) NOT NULL,
	"icon" varchar(40),
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "specialties_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "appointment_requests" ADD CONSTRAINT "appointment_requests_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_requests" ADD CONSTRAINT "appointment_requests_facility_id_healthcare_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."healthcare_facilities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_facilities" ADD CONSTRAINT "doctor_facilities_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_facilities" ADD CONSTRAINT "doctor_facilities_facility_id_healthcare_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."healthcare_facilities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_specialty_id_specialties_id_fk" FOREIGN KEY ("specialty_id") REFERENCES "public"."specialties"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "healthcare_facilities" ADD CONSTRAINT "healthcare_facilities_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "healthcare_reviews" ADD CONSTRAINT "healthcare_reviews_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "appointment_requests_status_idx" ON "appointment_requests" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "doctor_facilities_facility_idx" ON "doctor_facilities" USING btree ("facility_id");--> statement-breakpoint
CREATE INDEX "doctors_specialty_status_idx" ON "doctors" USING btree ("specialty_id","status");--> statement-breakpoint
CREATE INDEX "healthcare_facilities_type_status_idx" ON "healthcare_facilities" USING btree ("type","status");--> statement-breakpoint
CREATE INDEX "healthcare_facilities_area_idx" ON "healthcare_facilities" USING btree ("area");--> statement-breakpoint
CREATE UNIQUE INDEX "healthcare_reviews_one_per_target" ON "healthcare_reviews" USING btree ("target_type","target_id","user_id");--> statement-breakpoint
CREATE INDEX "healthcare_reviews_target_idx" ON "healthcare_reviews" USING btree ("target_type","target_id","status");
--> statement-breakpoint
INSERT INTO "specialties" ("slug","name","icon","sort_order") VALUES
 ('general-physician','General physician','stethoscope',1),
 ('dentist','Dentist','tooth',2),
 ('paediatrics','Paediatrics','baby',3),
 ('cardiology','Cardiology','heart-pulse',4),
 ('orthopaedics','Orthopaedics','bone',5),
 ('eye-care','Eye care','eye',6),
 ('dermatology','Dermatology','droplet',7),
 ('gynaecology','Gynaecology','venus',8),
 ('ayurveda','Ayurveda','leaf',9),
 ('ent','ENT','ear',10)
ON CONFLICT ("slug") DO NOTHING;
--> statement-breakpoint
INSERT INTO "insurers" ("slug","name") VALUES ('thiqa','Thiqa'),('daman','Daman') ON CONFLICT ("slug") DO NOTHING;
