import { pgTable, uuid, varchar, text, timestamp, boolean, jsonb } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';
import { businessDocumentTypeEnum } from './enums';
import type { OcrExtractedFields } from '@/lib/ocr';

// Registration Phase 3.1 — every file a business owner uploads (trade
// license, certificates, registration papers), one row per upload. Kept
// separate from `licenses` below: this is the raw upload + whatever OCR
// happened to read off it, `licenses` is the reviewed, structured record
// an owner has confirmed (or edited) and an admin has verified.
export const businessDocuments = pgTable('business_documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id')
    .notNull()
    .references(() => businesses.id, { onDelete: 'cascade' }),
  documentType: businessDocumentTypeEnum('document_type').notNull().default('license'),
  fileUrl: text('file_url').notNull(),
  ocrExtractedData: jsonb('ocr_extracted_data').$type<OcrExtractedFields>(),
  uploadDate: timestamp('upload_date').notNull().defaultNow(),
});

// The reviewed, structured license record — task 1's own field list
// (business_id, license_number unique, issuer, expiry_date, is_verified)
// has no `document_id` back-reference, so this is deliberately not a
// strict 1:1 extension of a single businessDocuments row: an owner can
// re-upload/re-OCR a document any number of times before confirming the
// fields that actually get saved here via saveLicenseDetails. Multiple
// rows per business are allowed (a license gets renewed with a new
// number over the years) — only `licenseNumber` itself is globally
// unique, matching the task's own field list literally.
export const licenses = pgTable('licenses', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id')
    .notNull()
    .references(() => businesses.id, { onDelete: 'cascade' }),
  licenseNumber: varchar('license_number', { length: 100 }).notNull().unique(),
  issuer: varchar('issuer', { length: 200 }),
  expiryDate: timestamp('expiry_date'),
  isVerified: boolean('is_verified').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
