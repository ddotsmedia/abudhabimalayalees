CREATE TYPE "public"."service_booking_status" AS ENUM('pending', 'confirmed', 'completed', 'cancelled');--> statement-breakpoint
CREATE TABLE "service_availability" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_id" uuid NOT NULL,
	"day_of_week" integer NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"is_available" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "service_availability_service_day_unique" UNIQUE("service_id","day_of_week"),
	CONSTRAINT "service_availability_day_of_week_range" CHECK ("service_availability"."day_of_week" >= 0 AND "service_availability"."day_of_week" <= 6),
	CONSTRAINT "service_availability_time_order" CHECK ("service_availability"."end_time" > "service_availability"."start_time")
);
--> statement-breakpoint
CREATE TABLE "service_bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"booking_date" date NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"status" "service_booking_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "service_availability" ADD CONSTRAINT "service_availability_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_bookings" ADD CONSTRAINT "service_bookings_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_bookings" ADD CONSTRAINT "service_bookings_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "service_availability_service_id_idx" ON "service_availability" USING btree ("service_id");--> statement-breakpoint
CREATE UNIQUE INDEX "service_bookings_service_date_time_unique" ON "service_bookings" USING btree ("service_id","booking_date","start_time") WHERE "service_bookings"."status" != 'cancelled';--> statement-breakpoint
CREATE INDEX "service_bookings_service_id_booking_date_idx" ON "service_bookings" USING btree ("service_id","booking_date");--> statement-breakpoint
CREATE INDEX "service_bookings_member_id_idx" ON "service_bookings" USING btree ("member_id");