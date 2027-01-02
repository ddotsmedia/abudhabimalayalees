CREATE TABLE "page_views" (
	"day" date NOT NULL,
	"path" varchar(80) NOT NULL,
	"source" varchar(12) NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "page_views_day_path_source_pk" PRIMARY KEY("day","path","source")
);
--> statement-breakpoint
CREATE TABLE "visitor_days" (
	"day" date NOT NULL,
	"code" varchar(32) NOT NULL,
	CONSTRAINT "visitor_days_day_code_pk" PRIMARY KEY("day","code")
);
