import { pgTable, uuid, varchar, text, boolean, jsonb, timestamp, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';

// Business Directory Phase 1.4 — "similar to Phase 3 News posts" for
// the column shape (slug, featured image, rich text, published flag),
// but the actual publish workflow is owner-submits/admin-approves (see
// businesses.createCaseStudy/publishCaseStudy), not News's pure
// admin-curated model — so this is its own table, not a reuse of
// `posts`. `galleryPhotos` is a plain `string[]` of storage URLs (no
// per-photo caption/tag metadata — task 1's own literal "JSONB array"
// wording, nothing richer specified). Global slug uniqueness (like
// `posts.slug`), not scoped per-business — same simplicity choice as
// News, and the detail route already carries `businessId` in its own
// path for context regardless.
export const caseStudies = pgTable(
  'case_studies',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    challengeSection: text('challenge_section').notNull(),
    solutionSection: text('solution_section').notNull(),
    resultsSection: text('results_section').notNull(),
    featuredImageUrl: text('featured_image_url'),
    galleryPhotos: jsonb('gallery_photos').$type<string[]>().notNull().default([]),
    clientName: varchar('client_name', { length: 200 }),
    clientIndustry: varchar('client_industry', { length: 120 }),
    isPublished: boolean('is_published').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    // `/business-directory/[id]/case-studies`' own "list published case
    // studies for this business" query filters both together.
    index('case_studies_business_id_is_published_idx').on(table.businessId, table.isPublished),
  ]
);
