import { z } from 'zod';
import { isAiConfigured, AI_MODEL } from './profile-optimizer';
import { BUSINESS_DOCUMENT_TYPE_VALUES } from '@/server/db/schema/enums';
import type { OcrExtractedFields } from '@/lib/ocr';

// Business Registration Steps 3-4 — "AI Document Verification... auto-
// detect document type (Claude Vision), extract key info." Genuinely
// new lib (no vision-capable AI feature exists anywhere in this app —
// confirmed via a full `src/lib/ai` grep before writing this; every
// existing lib here is text-only). Same raw-fetch-to-Claude pattern as
// every other AI lib (`business-description-generator.ts` etc.), reusing
// `AI_MODEL`/`isAiConfigured` rather than a new model constant or the
// `@anthropic-ai/sdk` package — the only difference from the text-only
// libs is an `image` content block alongside the text prompt, which the
// Messages API supports on the same model/endpoint, no SDK required.
//
// Images only (JPEG/PNG) — Claude's Messages API `image` content block
// takes a base64 raster image, not a PDF. This app's Tesseract-based
// `runLicenseOcr` already has its own separate PDF text-layer path
// (`pdf-parse`); a PDF uploaded through the new generalized document
// route simply skips Vision extraction and relies on that existing
// Tesseract path when `documentType === 'license'`, or goes unextracted
// (owner enters details manually) for every other type — a disclosed
// gap, not a silent one, same posture as every other "AI may not be
// configured" fallback in this app.
const MAX_TOKENS = 500;

export type VisionExtractionResult = {
  detectedType: (typeof BUSINESS_DOCUMENT_TYPE_VALUES)[number] | null;
  fields: OcrExtractedFields;
};

function buildPrompt(expectedType: string, businessName: string, emirate: string | null): string {
  return `You are reviewing a UAE business document (declared type: "${expectedType}") uploaded during registration for a business named "${businessName}"${emirate ? ` in ${emirate}` : ''}.

Look at the image and:
1. Identify what kind of document this actually is — one of: ${BUSINESS_DOCUMENT_TYPE_VALUES.join(', ')}.
2. Extract, if visible: the business/entity name on the document, any license or reference number, the issuing authority, and any expiry date (format as YYYY-MM-DD if possible).
3. Give an overall confidence 0-100 for how legible/certain this reading is.

If the image is not a real document (blank, unrelated photo, unreadable), set every extracted field to null and confidence to 0.

Respond with ONLY a JSON object matching this exact shape, no other text:
{"detectedType":"license|certificate|registration|vat_certificate|bank_statement|id_copy|insurance|other|null","businessName":"string or null","licenseNumber":"string or null","issuer":"string or null","expiryDate":"string or null","confidence":0-100}`;
}

const schema = z.object({
  detectedType: z.enum(BUSINESS_DOCUMENT_TYPE_VALUES).nullable(),
  businessName: z.string().trim().min(1).nullable(),
  licenseNumber: z.string().trim().min(1).nullable(),
  issuer: z.string().trim().min(1).nullable(),
  expiryDate: z.string().trim().min(1).nullable(),
  confidence: z.number().min(0).max(100),
});

const VISION_MIME_TYPES = new Set(['image/jpeg', 'image/png']);

export async function extractDocumentDataWithVision(
  buffer: Buffer,
  mimeType: string,
  expectedType: string,
  businessName: string,
  emirate: string | null
): Promise<VisionExtractionResult | null> {
  if (!isAiConfigured() || !VISION_MIME_TYPES.has(mimeType)) return null;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: AI_MODEL,
        max_tokens: MAX_TOKENS,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: mimeType, data: buffer.toString('base64') } },
              { type: 'text', text: buildPrompt(expectedType, businessName, emirate) },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      console.error(`[document-vision-extractor] Anthropic API returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    const jsonText = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    const parsed = schema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) {
      console.error('[document-vision-extractor] Claude response failed schema validation:', parsed.error.message);
      return null;
    }

    return {
      detectedType: parsed.data.detectedType,
      fields: {
        businessName: parsed.data.businessName,
        licenseNumber: parsed.data.licenseNumber,
        issuer: parsed.data.issuer,
        expiryDate: parsed.data.expiryDate,
        confidence: parsed.data.confidence,
      },
    };
  } catch (err) {
    console.error('[document-vision-extractor] extraction failed:', err);
    return null;
  }
}
