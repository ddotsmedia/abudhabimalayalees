import { pgTable, uuid, varchar, text, timestamp, boolean, jsonb } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';
import { businessOwnerDesignationEnum } from './enums';

// Business Registration Steps 5-7 — Step 5's own colocated jsonb type,
// same "small, owner-editable, no independent identity" pattern as
// `HolidayHoursEntry` on `businesses.ts`. Deliberately NOT a reuse of
// `src/lib/ocr.ts`'s `OcrExtractedFields` (businessName/licenseNumber/
// issuer/expiryDate) — a *personal* ID document (Emirates ID/passport)
// has a genuinely different field set (a person's name, not a
// business's; a national ID number, not a license number; nationality
// and date of birth, which no business document has at all). Forcing
// this into the business-document shape would either drop real fields
// or misuse `licenseNumber` to mean "ID number," both worse than a
// small dedicated type.
export type OwnerIdExtractedFields = {
  fullName: string | null;
  idNumber: string | null;
  nationality: string | null;
  dateOfBirth: string | null;
  expiryDate: string | null;
  confidence: number | null;
};

// Business Registration Steps 5-7 — Step 5 "Business Owner & Authorized
// Person." Genuinely new domain: no existing table anywhere in this
// schema captures a business's declared owner/authorized-person identity
// (`businesses.ownerId` is the *platform account* that registered the
// business — a real `user` row, not a structured Emirates-ID-backed
// person record with nationality/DOB/designation/signature/bank
// details). A new table, not new columns on `businesses` itself — same
// "genuinely new domain gets its own table" precedent as
// `business_locations`/`business_documents`, and this row has its own
// independent lifecycle (an owner fills this in well after the business
// itself already exists and is published).
//
// One row per business (`businessId` unique) — the brief describes a
// single "Business Owner & Authorized Person" section, not a list of
// multiple people, so this models "the one declared authorized person,"
// re-saved via `upsertOwnerInfo`, not a growing roster.
export const businessOwners = pgTable('business_owners', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id')
    .notNull()
    .unique()
    .references(() => businesses.id, { onDelete: 'cascade' }),
  fullName: varchar('full_name', { length: 200 }),
  nationality: varchar('nationality', { length: 100 }),
  // Stored normalized as "784-YYYY-NNNNNNN-N" (see
  // src/lib/emirates-id-validation.ts's own `formatEmiratesId`) — never
  // masked at rest (masking is a display-only concern, same posture as
  // `businesses.phone`; unlike the bank fields below, an Emirates ID
  // number alone isn't a funds-movement credential, so it isn't run
  // through vault-encryption).
  emiratesId: varchar('emirates_id', { length: 20 }),
  dateOfBirth: timestamp('date_of_birth'),
  designation: businessOwnerDesignationEnum('designation').notNull().default('owner'),

  // ID document upload — see `/api/businesses/upload-owner-id` and
  // `src/lib/ai/owner-id-vision-extractor.ts`.
  idDocumentUrl: text('id_document_url'),
  idOcrExtractedData: jsonb('id_ocr_extracted_data').$type<OwnerIdExtractedFields>(),
  // The Step 5 "show extracted data for confirmation" checkbox — same
  // owner-confirms-then-locks-in pattern as `business_documents.
  // ownerConfirmed` (Steps 3-4), kept as a separate boolean here rather
  // than reusing that column since this table is a different row
  // entirely (no `business_documents` row is created for the owner ID —
  // see BLOCKERS.md for why this is a deliberate near-duplicate of that
  // table's 'id_copy' slot, not a reuse of it).
  idOwnerConfirmed: boolean('id_owner_confirmed').notNull().default(false),

  // Step 5 "Contact Information... auto-fill from Step 3... Can change
  // to different contact." Nullable = "use the business's own phone/
  // email" (auto-fill happens client-side by reading the business's own
  // `phone`/`whatsapp`/`email` as the initial field value — no need to
  // duplicate those into this table just to display them); a value
  // here means the owner explicitly typed something different.
  contactPhone: varchar('contact_phone', { length: 40 }),
  contactMobile: varchar('contact_mobile', { length: 40 }),
  contactEmail: varchar('contact_email', { length: 120 }),

  // Step 5 "Signature Upload" — either drawn (canvas -> PNG) or
  // uploaded (image file), both end up as one stored image URL;
  // `signatureSource` is display-only ("Drawn signature" vs "Uploaded
  // signature"), not branching logic anywhere else.
  signatureUrl: text('signature_url'),
  signatureSource: varchar('signature_source', { length: 20 }),

  // Step 5 "Bank Account Details (Optional)... For verification only."
  // `bankAccountNumber`/`bankIban` are real funds-movement-adjacent
  // credentials (unlike the Emirates ID number above) — encrypted at
  // rest via `src/lib/vault-encryption.ts`'s existing AES-256-GCM
  // helpers (Registration Phase 4.4's document-vault key), same
  // reasoning that file's own header comment already establishes for
  // vault documents. The `*Last4` companions are plaintext by design —
  // a masked "•••• 1234" display must never require a decrypt round
  // trip just to render the settings card.
  bankName: varchar('bank_name', { length: 150 }),
  bankAccountNumberCiphertext: text('bank_account_number_ciphertext'),
  bankAccountNumberLast4: varchar('bank_account_number_last4', { length: 4 }),
  bankAccountHolderName: varchar('bank_account_holder_name', { length: 200 }),
  bankIbanCiphertext: text('bank_iban_ciphertext'),
  bankIbanLast4: varchar('bank_iban_last4', { length: 4 }),

  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
