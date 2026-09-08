// Advanced Business Registration Form, round 2 — Step 2's "manual
// license number entry (fallback), UAE 15-digit format." No existing
// format check for `licenses.licenseNumber` exists anywhere in this
// codebase (that column is free-text `varchar(100)`, unique, holding
// whatever an owner types or OCR extracts — see business-documents.ts's
// own comment on why it's deliberately not a strict format). This is a
// new, additive UI-level format check for the specific "type it in by
// hand" fallback path, not a retroactive constraint on the column
// itself — same "new writes only" posture this codebase already uses
// for NAP phone-format enforcement (src/lib/nap-validation.ts).
// Digits-only, exactly 15 — dashes/spaces are stripped before the
// check so a user pasting a formatted number (e.g. from a PDF) isn't
// wrongly rejected for punctuation alone.
const UAE_LICENSE_NUMBER_REGEX = /^\d{15}$/;

export function normalizeLicenseNumber(raw: string): string {
  return raw.replace(/[\s-]/g, '');
}

export function isValidUaeLicenseNumberFormat(raw: string): boolean {
  return UAE_LICENSE_NUMBER_REGEX.test(normalizeLicenseNumber(raw));
}
