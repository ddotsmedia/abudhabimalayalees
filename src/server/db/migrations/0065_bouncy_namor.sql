CREATE TABLE "web_vitals_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(20) NOT NULL,
	"value" double precision NOT NULL,
	"rating" varchar(20),
	"path" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "web_vitals_log_name_created_at_idx" ON "web_vitals_log" USING btree ("name","created_at");