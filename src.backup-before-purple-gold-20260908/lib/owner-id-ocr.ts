import { createWorker } from 'tesseract.js';
import type { OwnerIdExtractedFields } from '@/server/db/schema/business-owners';

// Business Registration Steps 5-7 — Step 5's Tesseract fallback for the
// owner ID document, sibling to `src/lib/ocr.ts`'s own `runOcr`/
// `extractFields` but over a genuinely different field set (a personal
// ID's name/ID-number/nationality/DOB, not a business license's
// name/license-number/issuer) — see `business-owners.ts`'s own
// `OwnerIdExtractedFields` comment for why this isn't a reuse of that
// file's `OcrExtractedFields`. Kept as its own file rather than adding
// a second `extractFields`-like function to `ocr.ts` itself, same
// "new domain gets its own file" precedent as
// `document-vision-extractor.ts` being separate from
// `business-description-generator.ts`.
function matchFirst(text: string, patterns: RegExp[]): string | null {
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match?.[1]) return match[1].trim();
  }
  return null;
}

export function extractOwnerIdFields(rawText: string, confidence: number | null = null): OwnerIdExtractedFields {
  return {
    fullName: matchFirst(rawText, [/name\s*[:\-]\s*(.+)/i, /full\s*name\s*[:\-]\s*(.+)/i]),
    idNumber: matchFirst(rawText, [/(?:id\s*number|identity\s*no\.?)\s*[:\-]?\s*(784[\-\s]?\d{4}[\-\s]?\d{7}[\-\s]?\d)/i, /(784[\-\s]?\d{4}[\-\s]?\d{7}[\-\s]?\d)/]),
    nationality: matchFirst(rawText, [/nationality\s*[:\-]\s*([A-Za-z ]+)/i]),
    dateOfBirth: matchFirst(rawText, [/date\s*of\s*birth\s*[:\-]?\s*([0-9]{1,2}[/\-.][0-9]{1,2}[/\-.][0-9]{2,4})/i, /\bdob\s*[:\-]?\s*([0-9]{1,2}[/\-.][0-9]{1,2}[/\-.][0-9]{2,4})/i]),
    expiryDate: matchFirst(rawText, [/expir(?:y|es|ation)(?:\s*date)?\s*[:\-]?\s*([0-9]{1,2}[/\-.][0-9]{1,2}[/\-.][0-9]{2,4})/i]),
    confidence,
  };
}

export async function runOwnerIdOcr(buffer: Buffer): Promise<{ rawText: string; fields: OwnerIdExtractedFields }> {
  const worker = await createWorker('eng');
  try {
    const {
      data: { text, confidence },
    } = await worker.recognize(buffer);
    return { rawText: text, fields: extractOwnerIdFields(text, confidence) };
  } finally {
    await worker.terminate();
  }
}
