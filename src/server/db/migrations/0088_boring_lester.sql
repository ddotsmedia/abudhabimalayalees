CREATE TABLE "business_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"slug" varchar(160) NOT NULL,
	"parent_id" uuid,
	"description" text,
	"level" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_categories_slug_unique" UNIQUE("slug"),
	CONSTRAINT "business_categories_level_range" CHECK ("business_categories"."level" >= 1 AND "business_categories"."level" <= 3)
);
--> statement-breakpoint
CREATE TABLE "business_registration_drafts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"form_data" jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_registration_drafts_owner_id_unique" UNIQUE("owner_id")
);
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "category_id" uuid;--> statement-breakpoint
ALTER TABLE "business_categories" ADD CONSTRAINT "business_categories_parent_id_business_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."business_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_registration_drafts" ADD CONSTRAINT "business_registration_drafts_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "business_categories_parent_id_idx" ON "business_categories" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "business_categories_level_idx" ON "business_categories" USING btree ("level");--> statement-breakpoint
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_category_id_business_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."business_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- Advanced Business Registration Form, round 2 -- reference-data seed
-- for the new business_categories taxonomy, colocated directly in this
-- additive migration, same precedent as product_categories' own
-- migration 0056 (see that migration's own comment and BLOCKERS.md
-- #157 -- "reference data via migration INSERT, not `pnpm db:seed`" is
-- specifically about this project's own demo/fake-data seed script,
-- not genuinely static taxonomy data a feature needs to function at
-- all). Exactly the task brief's own literal tree (4 Level 1 groups,
-- 12 Level 2 categories, 3 Level 3 leaves under Restaurant only -- the
-- brief gives no Level 3 breakdown for any other Level 2 node, so
-- those 11 stay leaf-selectable at Level 2, not artificially padded
-- with invented Level 3 rows). Idempotent via `ON CONFLICT (slug) DO
-- NOTHING`; each Level 2/3 row resolves its own parent_id via a
-- `SELECT ... WHERE slug = '<parent-slug>'` against the row inserted
-- immediately above it, safe because this block runs strictly
-- parent-before-child.
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") VALUES (gen_random_uuid(), 'Food & Beverage', 'food-beverage', NULL, 1) ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Restaurant', 'restaurant', "id", 2 FROM "business_categories" WHERE "slug" = 'food-beverage' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Italian', 'restaurant-italian', "id", 3 FROM "business_categories" WHERE "slug" = 'restaurant' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Arabic', 'restaurant-arabic', "id", 3 FROM "business_categories" WHERE "slug" = 'restaurant' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Asian', 'restaurant-asian', "id", 3 FROM "business_categories" WHERE "slug" = 'restaurant' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Cafe', 'cafe', "id", 2 FROM "business_categories" WHERE "slug" = 'food-beverage' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Bakery', 'bakery', "id", 2 FROM "business_categories" WHERE "slug" = 'food-beverage' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") VALUES (gen_random_uuid(), 'Healthcare', 'healthcare', NULL, 1) ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Clinic', 'clinic', "id", 2 FROM "business_categories" WHERE "slug" = 'healthcare' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Pharmacy', 'pharmacy', "id", 2 FROM "business_categories" WHERE "slug" = 'healthcare' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Hospital', 'hospital', "id", 2 FROM "business_categories" WHERE "slug" = 'healthcare' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") VALUES (gen_random_uuid(), 'Salon & Spa', 'salon-spa', NULL, 1) ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Hair Salon', 'hair-salon', "id", 2 FROM "business_categories" WHERE "slug" = 'salon-spa' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Beauty Salon', 'beauty-salon', "id", 2 FROM "business_categories" WHERE "slug" = 'salon-spa' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Massage', 'massage', "id", 2 FROM "business_categories" WHERE "slug" = 'salon-spa' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") VALUES (gen_random_uuid(), 'Real Estate', 'real-estate', NULL, 1) ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Broker', 'broker', "id", 2 FROM "business_categories" WHERE "slug" = 'real-estate' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Developer', 'developer', "id", 2 FROM "business_categories" WHERE "slug" = 'real-estate' ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
INSERT INTO "business_categories" ("id", "name", "slug", "parent_id", "level") SELECT gen_random_uuid(), 'Property Management', 'property-management', "id", 2 FROM "business_categories" WHERE "slug" = 'real-estate' ON CONFLICT ("slug") DO NOTHING;