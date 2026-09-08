import { z } from 'zod';
import { isAiConfigured, AI_MODEL } from './profile-optimizer';
import type { OwnerIdExtractedFields } from '@/server/db/schema/business-owners';

// Business Registration Steps 5-7 — Step 5's "AI extraction (Claude
// Vision): Extract name, ID #, nationality, DOB, expiry." Sibling to
// `document-vision-extractor.ts`, same raw-fetch-to-Claude pattern
// (`AI_MODEL`/`isAiConfigured` reused, no `@anthropic-ai/sdk`
// dependency), kept as its own file rather than widening that one — the
// prompt/response shape here is genuinely different (a person's
// identity fields, not a business document's), same reasoning
// `owner-id-ocr.ts` gives for not reusing `ocr.ts`'s `extractFields`.
// Images only (JPEG/PNG) — same Messages-API `image`-content-block
// limitation as `document-vision-extractor.ts`; a PDF ID scan falls
// back to `runOwnerIdOcr`'s Tesseract path only.
const MAX_TOKENS = 400;

export type OwnerIdVisionResult = { fields: OwnerIdExtractedFields };

function buildPrompt(): string {
  return `You are reviewing a photo of a personal government-issued ID document (e.g. UAE Emirates ID, passport) uploaded by a business's declared owner/authorized person during registration.

Look at the image and extract, if visible: the person's full name, their ID/passport number, their nationality, their date of birth, and any expiry date. Format all dates as YYYY-MM-DD if possible.

Give an overall confidence 0-100 for how legible/certain this reading is.

If the image is not a real ID document (blank, unrelated photo, unreadable), set every extracted field to null and confidence to 0.

Respond with ONLY a JSON object matching this exact shape, no other text:
{"fullName":"string or null","idNumber":"string or null","nationality":"string or null","dateOfBirth":"string or null","expiryDate":"string or null","confidence":0-100}`;
}

const schema = z.object({
  fullName: z.string().trim().min(1).nullable(),
  idNumber: z.string().trim().min(1).nullable(),
  nationality: z.string().trim().min(1).nullable(),
  dateOfBirth: z.string().trim().min(1).nullable(),
  expiryDate: z.string().trim().min(1).nullable(),
  confidence: z.number().min(0).max(100),
});

const VISION_MIME_TYPES = new Set(['image/jpeg', 'image/png']);

export async function extractOwnerIdDataWithVision(buffer: Buffer, mimeType: string): Promise<OwnerIdVisionResult | null> {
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
              { type: 'text', text: buildPrompt() },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      console.error(`[owner-id-vision-extractor] Anthropic API returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    const jsonText = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    const parsed = schema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) {
      console.error('[owner-id-vision-extractor] Claude response failed schema validation:', parsed.error.message);
      return null;
    }

    return { fields: parsed.data };
  } catch (err) {
    console.error('[owner-id-vision-extractor] extraction failed:', err);
    return null;
  }
}
