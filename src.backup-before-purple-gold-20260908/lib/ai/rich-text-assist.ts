import { z } from 'zod';
import { isAiConfigured, AI_MODEL } from './profile-optimizer';

// PWA & Rich Text Phase 3 — the brief's "AI-powered TipTap features"
// (autocomplete/grammar/tone), gated behind the same `isAiConfigured()`/
// `AI_MODEL` pattern as every other AI lib in this app (business-
// description-generator.ts, document-vision-extractor.ts, etc.).
// `AI_MODEL` (profile-optimizer.ts) is already `claude-haiku-4-5-
// 20251001` — this session's own "Haiku default" rule is already what
// this constant is, so it's reused directly rather than a second,
// possibly-drifting copy. Same raw-fetch-to-Anthropic pattern, same
// graceful-null-on-failure/unconfigured contract as every sibling file
// in src/lib/ai — since ANTHROPIC_API_KEY is confirmed absent on this
// deployment (checked repeatedly by prior phases), every function here
// degrades to a silent `null` return, exactly like the rest.
const MAX_TOKENS = 400;
const MAX_INPUT_CHARS = 4000;

async function callHaiku(prompt: string): Promise<string | null> {
  if (!isAiConfigured()) return null;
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
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) {
      console.error(`[rich-text-assist] Anthropic API returned ${res.status}`);
      return null;
    }
    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    return text.trim() || null;
  } catch (err) {
    console.error('[rich-text-assist] request failed:', err);
    return null;
  }
}

const jsonSchema = z.object({ text: z.string().trim().min(1) });

function extractJson(raw: string): string | null {
  const jsonText = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  try {
    const parsed = jsonSchema.parse(JSON.parse(jsonText));
    return parsed.text;
  } catch {
    return null;
  }
}

// Continues the plain text the user has typed so far with 1-2 more
// sentences in the same voice — the editor's own "AI continue" affordance
// inserts the result at the cursor, never auto-replaces existing content.
export async function suggestContinuation(plainText: string): Promise<string | null> {
  const trimmed = plainText.trim().slice(-MAX_INPUT_CHARS);
  if (!trimmed) return null;
  const raw = await callHaiku(
    `Continue this text naturally with 1-2 more sentences in the same tone and voice. Do not repeat any of the existing text.\n\nExisting text:\n"""${trimmed}"""\n\nRespond with ONLY a JSON object: {"text":"the continuation text only"}`
  );
  return raw ? extractJson(raw) : null;
}

// Grammar/spelling correction — returns the corrected FULL text (the
// caller replaces the whole editor content with the result, same
// "accept the suggestion as-is" posture as business-description-
// generator's own AI suggestion flow), preserving meaning and length.
export async function checkGrammar(plainText: string): Promise<string | null> {
  const trimmed = plainText.trim().slice(0, MAX_INPUT_CHARS);
  if (!trimmed) return null;
  const raw = await callHaiku(
    `Fix any grammar, spelling, and punctuation errors in this text. Preserve the original meaning, tone, and paragraph breaks exactly — do not rewrite or rephrase anything that is already correct.\n\nText:\n"""${trimmed}"""\n\nRespond with ONLY a JSON object: {"text":"the corrected text"}`
  );
  return raw ? extractJson(raw) : null;
}

export type RichTextTone = 'professional' | 'friendly' | 'concise';

const TONE_INSTRUCTIONS: Record<RichTextTone, string> = {
  professional: 'more professional and polished, suitable for a business directory listing',
  friendly: 'warmer and more conversational, while staying appropriate for a public community website',
  concise: 'more concise — cut it down to the essential points, removing filler',
};

// Rewrites the whole text in a different tone — same "returns the full
// replacement text" contract as checkGrammar above.
export async function adjustTone(plainText: string, tone: RichTextTone): Promise<string | null> {
  const trimmed = plainText.trim().slice(0, MAX_INPUT_CHARS);
  if (!trimmed) return null;
  const raw = await callHaiku(
    `Rewrite this text to be ${TONE_INSTRUCTIONS[tone]}. Keep the same core information and roughly the same length.\n\nText:\n"""${trimmed}"""\n\nRespond with ONLY a JSON object: {"text":"the rewritten text"}`
  );
  return raw ? extractJson(raw) : null;
}
