import { pgTable, uuid, varchar, text, numeric, integer, boolean, timestamp, jsonb, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';
import { moqUnitEnum } from './enums';

// Business Directory Phase 9.1 — a dedicated B2B product catalog, a
// genuinely new table rather than an extension of Business Directory
// Phase 2.1's `services` (see BLOCKERS.md #153 for the full "why not
// just extend services" reasoning). `services` is priced per-item with
// an optional duration and has no notion of bulk/wholesale ordering at
// all — no `sku`, no minimum-order-quantity concept, no lead time, no
// per-photo array on the row itself (it uses a separate `service_photos`
// join table, see that schema's own header comment). This table's own
// fields (`sku`, `minOrderQuantity`/`moqUnit`, `leadTimeDays`) exist
// specifically because a B2B supplier catalog needs them and a
// service/booking catalog never did.
//
// `unitPrice` is `numeric(10,2)`, matching `services.price`'s own
// precision choice — same "real-world fractional currency" reasoning,
// and required (not nullable) since task 1's own field list never
// marks it optional the way `sku`/`description`/`category` are.
// `currency` defaults to `'AED'`, same convention as `services.currency`.
//
// `productPhotos` is a plain `jsonb` array of URL strings living
// directly on the row (task 1's own literal "product_photos JSONB
// array"), not a second join table mirroring `service_photos` — the
// brief specifies the column's exact shape itself, and case-studies'
// `galleryPhotos` (also jsonb array-of-URL-strings, on the same
// businesses schema) is the closer, already-established precedent for
// that shape than services' join-table design. See BLOCKERS.md #153.
//
// `moqUnit` values (`pieces`/`kg`/`liters`/`meters`/`boxes`/`pallets`/
// `tons`) are a closed enum per task 1's own literal "pieces/kg/
// liters/etc" — picked as the units a UAE B2B wholesale supplier
// catalog realistically quotes MOQ in; documented in enums.ts.
export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 200 }).notNull(),
    sku: varchar('sku', { length: 100 }),
    description: text('description'),
    category: varchar('category', { length: 120 }),
    unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
    currency: varchar('currency', { length: 10 }).notNull().default('AED'),
    minOrderQuantity: integer('min_order_quantity').notNull().default(1),
    moqUnit: moqUnitEnum('moq_unit').notNull().default('pieces'),
    leadTimeDays: integer('lead_time_days'),
    productPhotos: jsonb('product_photos').$type<string[]>().notNull().default([]),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    // Same shape as `services_business_id_is_active_idx` — backs both
    // `getMyProducts`'s per-business list and `getProducts`'s public
    // active-only filter.
    index('products_business_id_is_active_idx').on(table.businessId, table.isActive),
  ]
);
