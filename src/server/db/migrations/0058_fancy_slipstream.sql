CREATE TABLE "industries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(160) NOT NULL,
	"name" varchar(150) NOT NULL,
	"description" text,
	"hero_image_url" text,
	"business_categories" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"product_category_slugs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"supplier_types" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "industries_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
INSERT INTO "industries" ("id", "slug", "name", "description", "business_categories", "product_category_slugs", "supplier_types", "display_order") VALUES (gen_random_uuid(), 'building-materials', 'Building Materials', 'Find trusted building materials suppliers, distributors, and manufacturers across the UAE.', '[]'::jsonb, '["building-materials"]'::jsonb, '[]'::jsonb, 1) ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "industries" ("id", "slug", "name", "description", "business_categories", "product_category_slugs", "supplier_types", "display_order") VALUES (gen_random_uuid(), 'healthcare', 'Healthcare', 'Connect with clinics, hospitals, and healthcare providers across the UAE.', '["medical"]'::jsonb, '[]'::jsonb, '[]'::jsonb, 2) ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "industries" ("id", "slug", "name", "description", "business_categories", "product_category_slugs", "supplier_types", "display_order") VALUES (gen_random_uuid(), 'retail', 'Retail', 'Discover retail shops and stores run by the Malayalee community across the UAE.', '["retail"]'::jsonb, '[]'::jsonb, '[]'::jsonb, 3) ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "industries" ("id", "slug", "name", "description", "business_categories", "product_category_slugs", "supplier_types", "display_order") VALUES (gen_random_uuid(), 'manufacturing', 'Manufacturing', 'Source from manufacturers and industrial equipment suppliers across the UAE.', '[]'::jsonb, '["industrial-equipment"]'::jsonb, '["manufacturer"]'::jsonb, 4) ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "industries" ("id", "slug", "name", "description", "business_categories", "product_category_slugs", "supplier_types", "display_order") VALUES (gen_random_uuid(), 'automotive', 'Automotive', 'Find automotive parts suppliers, garages, and dealers across the UAE.', '["automotive"]'::jsonb, '["automotive-parts"]'::jsonb, '[]'::jsonb, 5) ON CONFLICT ("slug") DO NOTHING;
