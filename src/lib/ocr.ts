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
};

function matchFirst(text: string, patterns: RegExp[]): string | null {
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match?.[1]) return match[1].trim();
  }
  return null;
}

export function extractFields(rawText: string): OcrExtractedFields {
  return {
    businessName: matchFirst(rawText, [/trade\s*name\s*[:\-]\s*(.+)/i, /business\s*name\s*[:\-]\s*(.+)/i]),
    licenseNumber: matchFirst(rawText, [/licen[sc]e\s*(?:no\.?|number|#)\s*[:\-]?\s*([A-Za-z0-9\-/]+)/i]),
    issuer: matchFirst(rawText, [/issu(?:ed\s*by|ing\s*authority|er)\s*[:\-]\s*(.+)/i]),
    expiryDate: matchFirst(rawText, [/expir(?:y|es|ation)(?:\s*date)?\s*[:\-]?\s*([0-9]{1,2}[/\-.][0-9]{1,2}[/\-.][0-9]{2,4})/i]),
  };
}

export async function runOcr(buffer: Buffer): Promise<{ rawText: string; fields: OcrExtractedFields }> {
  const worker = await createWorker('eng');
  try {
    const {
      data: { text },
    } = await worker.recognize(buffer);
    return { rawText: text, fields: extractFields(text) };
  } finally {
    await worker.terminate();
  }
}
