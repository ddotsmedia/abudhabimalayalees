CREATE TABLE "community_answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"text" varchar(3000) NOT NULL,
	"owner_id" text,
	"status" varchar(10) DEFAULT 'pending' NOT NULL,
	"note" varchar(400),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "community_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(120) NOT NULL,
	"title" varchar(160) NOT NULL,
	"details" varchar(2000) DEFAULT '' NOT NULL,
	"topic" varchar(40) NOT NULL,
	"owner_id" text,
	"status" varchar(10) DEFAULT 'pending' NOT NULL,
	"note" varchar(400),
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "community_questions_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "community_answers" ADD CONSTRAINT "community_answers_question_id_community_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."community_questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_answers" ADD CONSTRAINT "community_answers_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_questions" ADD CONSTRAINT "community_questions_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "community_answers_question_idx" ON "community_answers" USING btree ("question_id","status","created_at");--> statement-breakpoint
CREATE INDEX "community_answers_status_idx" ON "community_answers" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "community_answers_owner_idx" ON "community_answers" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "community_questions_status_idx" ON "community_questions" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "community_questions_owner_idx" ON "community_questions" USING btree ("owner_id");