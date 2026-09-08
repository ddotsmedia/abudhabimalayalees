import { pgTable, uuid, varchar, text, timestamp, boolean, jsonb, doublePrecision, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';
import { businessDocumentTypeEnum, businessDocumentReviewStatusEnum } from './enums';
import type { OcrExtractedFields } from '@/lib/ocr';

// Registration Phase 3.1 — every file a business owner uploads (trade
// license, certificates, registration papers), one row per upload. Kept
// separate from `licenses` below: this is the raw upload + whatever OCR
// happened to read off it, `licenses` is the reviewed, structured record
// an owner has confirmed (or edited) and an admin has verified.
export const businessDocuments = pgTable(
  'business_documents',
  {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id')
    .notNull()
    .references(() => businesses.id, { onDelete: 'cascade' }),
  documentType: businessDocumentTypeEnum('document_type').notNull().default('license'),
  fileUrl: text('file_url').notNull(),
  // `ocrExtractedData` is reused (not duplicated) for AI Vision results
  // too — Tesseract's `runLicenseOcr` and the new
  // `extractDocumentDataWithVision` both fill the exact same
  // `OcrExtractedFields` shape (businessName/licenseNumber/issuer/
  // expiryDate/confidence), so the JSON column and every existing
  // reader (`LicenseOCRDisplay`, `ExtractedDataEditor`) works unchanged
  // regardless of which extraction path produced the data.
  ocrExtractedData: jsonb('ocr_extracted_data').$type<OcrExtractedFields>(),
  uploadDate: timestamp('upload_date').notNull().defaultNow(),
  // Business Registration Steps 3-4 — every column below is nullable/
  // defaulted so every pre-existing row (license uploads from before
  // this phase) stays valid with no backfill required.
  //
  // A human-readable receipt id ("Doc-2026-A1B2C3"), shown to the owner
  // once upload completes. Derived from this row's own `id` at insert
  // time (see `/api/businesses/upload-document`'s own comment) rather
  // than a Postgres SEQUENCE — piggybacks on the UUID's own uniqueness
  // guarantee with zero risk of a race condition between two concurrent
  // uploads, at the cost of not being a purely numeric counter like the
  // brief's own literal "Doc-2026-000123" example. Nullable: every row
  // inserted via the old `/api/businesses/upload-license` route (still
  // used by the pre-existing `LicenseUploadSection`) never sets this.
  verificationId: varchar('verification_id', { length: 30 }).unique(),
  reviewStatus: businessDocumentReviewStatusEnum('review_status').notNull().default('queued'),
  // The Step 4 "I confirm this data is correct" checkbox — set via
  // `businesses.confirmDocumentData`, owner-only.
  ownerConfirmed: boolean('owner_confirmed').notNull().default(false),
  // Claude Vision's own best guess at what kind of document this is,
  // separate from `documentType` (the owner's declared slot) so a
  // mismatch ("owner picked Insurance, Vision read a bank statement")
  // is a real, visible signal rather than silently overwriting the
  // owner's own selection.
  aiDetectedType: businessDocumentTypeEnum('ai_detected_type'),
  aiConfidence: doublePrecision('ai_confidence'),
  reviewedByAdminId: text('reviewed_by_admin_id'),
  reviewedAt: timestamp('reviewed_at'),
  reviewNotes: text('review_notes'),
  },
  (table) => [index('business_documents_business_id_idx').on(table.businessId), index('business_documents_review_status_idx').on(table.reviewStatus)]
);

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
