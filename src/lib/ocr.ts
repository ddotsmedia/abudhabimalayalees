import { createWorker } from 'tesseract.js';

// Registration Phase 3.1 — server-only (tRPC resolvers run in Node, never
// imported from a 'use client' file). tesseract.js has no structured
// "extract these fields" mode — it only ever returns raw recognized text
// — so `extractFields` below is a plain regex heuristic over that text,
// modeled on real UAE trade license wording (DED-issued licenses label
// these fields "Trade Name," "License No," "Issued By/Issuing Authority,"
// "Expiry Date"). It's a best-effort first pass, not a guarantee — task
// 3's own "OCR-extracted fields (editable)" already assumes a human
// reviews/corrects whatever this returns before it's saved.
export type OcrExtractedFields = {
  businessName: string | null;
  licenseNumber: string | null;
  issuer: string | null;
  expiryDate: string | null;
  // Advanced Business Registration Form, round 2 — `LicenseOCRDisplay`'s
  // own "per-field confidence" badge. Tesseract.js's `recognize()` does
  // return a real overall-document confidence (0-100, `data.confidence`)
  // but nothing per-field/per-word at this API surface — so this is
  // that one real number, applied uniformly to every field this pass
  // actually extracted (a field left `null` gets no confidence value at
  // all, not a fabricated 0, since "not found" and "found with 0%
  // confidence" are different things the UI should say differently).
  // `null` for the PDF text-layer path (`runLicenseOcr`'s non-Tesseract
  // branch) — `pdf-parse` has no OCR confidence concept at all (it's
  // reading a real embedded text layer, not recognizing pixels), so
  // there's no honest number to report there.
  confidence: number | null;
};

function matchFirst(text: string, patterns: RegExp[]): string | null {
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match?.[1]) return match[1].trim();
  }
  return null;
}

export function extractFields(rawText: string, confidence: number | null = null): OcrExtractedFields {
  return {
    businessName: matchFirst(rawText, [/trade\s*name\s*[:\-]\s*(.+)/i, /business\s*name\s*[:\-]\s*(.+)/i]),
    licenseNumber: matchFirst(rawText, [/licen[sc]e\s*(?:no\.?|number|#)\s*[:\-]?\s*([A-Za-z0-9\-/]+)/i]),
    issuer: matchFirst(rawText, [/issu(?:ed\s*by|ing\s*authority|er)\s*[:\-]\s*(.+)/i]),
    expiryDate: matchFirst(rawText, [/expir(?:y|es|ation)(?:\s*date)?\s*[:\-]?\s*([0-9]{1,2}[/\-.][0-9]{1,2}[/\-.][0-9]{2,4})/i]),
    confidence,
  };
}

export async function runOcr(buffer: Buffer): Promise<{ rawText: string; fields: OcrExtractedFields }> {
  const worker = await createWorker('eng');
  try {
    const {
      data: { text, confidence },
    } = await worker.recognize(buffer);
    return { rawText: text, fields: extractFields(text, confidence) };
  } finally {
    await worker.terminate();
  }
}

export type LicenseFileContentType = 'image/jpeg' | 'image/png' | 'application/pdf';

// Advanced Business Registration Form — Step 2's PDF support for trade-
// license uploads (previously JPEG/PNG only). A UAE DED e-license PDF
// is typically digitally generated (a real text layer), not a scanned
// image, so `pdf-parse` (already a dependency, added for resume parsing
// last phase) extracts its text directly — no OCR needed, and no new
// image-rendering dependency to turn a PDF page into a bitmap Tesseract
// could read. A genuinely scanned/image-only PDF (no text layer) will
// extract empty text and `extractFields` will simply find nothing —
// same "best-effort first pass, human reviews it" contract this file's
// own header comment already establishes, not a new gap. Kept as a
// separate function rather than widening `runOcr` itself: that
// function's own two existing call sites (businesses.ts's
// uploadDocuments/uploadLicense) are image-only and this keeps their
// behavior/signature completely unchanged.
export async function runLicenseOcr(buffer: Buffer, contentType: LicenseFileContentType): Promise<{ rawText: string; fields: OcrExtractedFields }> {
  if (contentType !== 'application/pdf') return runOcr(buffer);

  const { PDFParse } = await import('pdf-parse');
  const parser = new PDFParse({ data: buffer });
  const result = await parser.getText();
  return { rawText: result.text, fields: extractFields(result.text) };
}
