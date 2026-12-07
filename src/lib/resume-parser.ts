import { z } from 'zod';
import { isAiConfigured, AI_MODEL } from '@/lib/ai/profile-optimizer';

// Advanced Professional Registration Form — Step 2's "Resume/CV Upload"
// AI extraction. Text extraction is format-specific (pdf-parse/mammoth/
// this app's own existing Tesseract OCR pipeline for an image resume,
// same `runOcr` used by Registration Phase 3.1's license verification —
// no second OCR integration), but the structured-extraction call itself
// reuses the exact raw-fetch-to-Anthropic pattern every other AI feature
// in this app already follows (business-search-parser.ts/linkedin-
// import.ts) — same model constant, same graceful-null-on-failure
// contract, not a new integration style.
export const SUPPORTED_RESUME_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
] as const;

const MAX_TOKENS = 1024;
// Anthropic's own per-request text limit is far higher than this, but a
// resume is a 1-2 page document — capping the text fed into the prompt
// keeps token spend bounded even if extraction produces an unexpectedly
// large wall of text (e.g. a malformed PDF).
const MAX_TEXT_CHARS = 8000;

const extractedEducationSchema = z.object({
  school: z.string().trim().max(200).nullable(),
  degree: z.string().trim().max(200).nullable(),
  field: z.string().trim().max(200).nullable(),
});

const extractedSchema = z.object({
  name: z.string().trim().max(255).nullable(),
  email: z.string().trim().max(255).nullable(),
  phone: z.string().trim().max(30).nullable(),
  headline: z.string().trim().max(200).nullable(),
  summary: z.string().trim().max(1000).nullable(),
  currentTitle: z.string().trim().max(200).nullable(),
  company: z.string().trim().max(200).nullable(),
  skills: z.array(z.string().trim().max(60)).max(30),
  experienceYears: z.number().min(0).max(60).nullable(),
  education: z.array(extractedEducationSchema).max(5),
});

export type ExtractedResumeData = z.infer<typeof extractedSchema>;

// Per-field confidence rather than one overall number (task's own "show
// AI confidence score for each field") — derived from whether Claude
// actually returned a non-null/non-empty value for that field, not a
// second model call asking "how sure are you" (which would double the
// AI spend for a number this app has no real use for beyond a UI
// checkmark/question-mark).
export type ResumeParseResult = { extracted: ExtractedResumeData; confidence: Record<keyof ExtractedResumeData, number> };

function computeConfidence(data: ExtractedResumeData): Record<keyof ExtractedResumeData, number> {
  return {
    name: data.name ? 0.9 : 0,
    email: data.email ? 0.9 : 0,
    phone: data.phone ? 0.8 : 0,
    headline: data.headline ? 0.7 : 0,
    summary: data.summary ? 0.6 : 0,
    currentTitle: data.currentTitle ? 0.7 : 0,
    company: data.company ? 0.7 : 0,
    skills: data.skills.length > 0 ? Math.min(0.9, 0.4 + data.skills.length * 0.05) : 0,
    experienceYears: data.experienceYears != null ? 0.6 : 0,
    education: data.education.length > 0 ? 0.7 : 0,
  };
}

async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  const { PDFParse } = await import('pdf-parse');
  const parser = new PDFParse({ data: buffer });
  const result = await parser.getText();
  return result.text;
}

async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

// Image resumes are stored but not machine-read (OCR was removed); the member fills the profile in by hand.
async function extractTextFromImage(_buffer: Buffer): Promise<string> {
  return '';
}

async function extractRawText(buffer: Buffer, contentType: (typeof SUPPORTED_RESUME_MIME_TYPES)[number]): Promise<string> {
  if (contentType === 'application/pdf') return extractTextFromPdf(buffer);
  if (contentType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return extractTextFromDocx(buffer);
  return extractTextFromImage(buffer);
}

function buildPrompt(resumeText: string): string {
  return `Extract structured data from this resume/CV text. Respond with ONLY a JSON object matching this exact shape, no other text, using null for anything not present:
{"name":"full name or null","email":"email or null","phone":"phone number or null","headline":"a short professional headline like 'Full Stack Developer' or 'Product Manager', inferred from the most recent role if not stated, or null","summary":"a 1-3 sentence professional summary, or null","currentTitle":"most recent/current job title or null","company":"most recent/current company or null","skills":["technical and professional skills mentioned, as an array of short strings, max 30"],"experienceYears":total years of professional experience as a number, estimated from work history dates if not stated, or null,"education":[{"school":"institution name or null","degree":"degree/qualification or null","field":"field of study or null"}]}

Resume text:
"""
${resumeText.slice(0, MAX_TEXT_CHARS)}
"""`;
}

// Same graceful-failure contract as every other AI lib in this app —
// unconfigured key, non-2xx, unparseable text extraction, or a reply
// that fails validation all degrade to `null` so the caller falls back
// to manual entry (task's own "Option C: Manual Entry") rather than
// throwing.
export async function parseResumeFile(buffer: Buffer, contentType: (typeof SUPPORTED_RESUME_MIME_TYPES)[number]): Promise<ResumeParseResult | null> {
  if (!isAiConfigured()) return null;

  let rawText: string;
  try {
    rawText = await extractRawText(buffer, contentType);
  } catch (err) {
    console.error('[resume-parser] text extraction failed:', err);
    return null;
  }

  if (!rawText.trim()) return null;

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
        messages: [{ role: 'user', content: buildPrompt(rawText) }],
      }),
    });

    if (!res.ok) {
      console.error(`[resume-parser] Anthropic API returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    const jsonText = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    const parsed = extractedSchema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) {
      console.error('[resume-parser] Claude response failed schema validation:', parsed.error.message);
      return null;
    }

    return { extracted: parsed.data, confidence: computeConfidence(parsed.data) };
  } catch (err) {
    console.error('[resume-parser] parse failed:', err);
    return null;
  }
}
