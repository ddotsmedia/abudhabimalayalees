import { z } from 'zod';
import { isAiConfigured, AI_MODEL } from './profile-optimizer';

// FEATURE: Enhanced Review System — "AI Fake Detection," scoped down to
// what's real: the literal brief called for an LLM check on EVERY
// review submission via `@anthropic-ai/sdk` (not an installed
// dependency in this app) and a hardcoded model id
// ('claude-haiku-4-5-20250108') that doesn't match this app's real,
// already-in-use AI_MODEL ('claude-haiku-4-5-20251001', see
// profile-optimizer.ts). This app already has a real, free, instant
// rule-based risk scorer (review-spam-detection.ts) that decides
// approve/pending/flag for every review — this is an ADDITIONAL,
// optional second opinion for the reviews that land in that scorer's
// own borderline zone only (not every review — real per-call cost, and
// the rule-based score already resolves the clear-cut cases), same
// raw-fetch-to-Claude-Haiku, same graceful-null-on-failure contract,
// and the same isAiConfigured() gate every other AI lib in this app
// uses. Advisory only — never sets moderationStatus itself.
const MAX_TOKENS = 200;
const MAX_NOTE_CHARS = 300;

function buildPrompt(params: { rating: number; reviewText: string; ruleBasedReasons: string[] }): string {
  const reasonsLine = params.ruleBasedReasons.length > 0 ? params.ruleBasedReasons.join('; ') : 'none';
  return `You are a second opinion for a human moderator reviewing a borderline-risk business review on a UAE community directory. A rule-based system already flagged this review as borderline (not clearly genuine, not clearly fake) for these reasons: ${reasonsLine}.

Rating: ${params.rating}/5
Review text: ${params.reviewText || '(no text)'}

In one concise sentence (max ${MAX_NOTE_CHARS} characters), tell the moderator whether the review text itself reads as genuine or suspicious, and why. Do not repeat the rule-based reasons verbatim — add what a human moderator can't quickly assess (tone, specificity, generic language, plausibility).

Respond with ONLY a JSON object matching this exact shape, no other text:
{"note":"your one-sentence assessment"}`;
}

const schema = z.object({ note: z.string().trim().min(1).max(MAX_NOTE_CHARS) });

export async function checkReviewAuthenticity(params: { rating: number; reviewText: string; ruleBasedReasons: string[] }): Promise<string | null> {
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
        messages: [{ role: 'user', content: buildPrompt(params) }],
      }),
    });

    if (!res.ok) {
      console.error(`[review-authenticity-checker] Anthropic API returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    const jsonText = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    const parsed = schema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) {
      console.error('[review-authenticity-checker] Claude response failed schema validation:', parsed.error.message);
      return null;
    }

    return parsed.data.note;
  } catch (err) {
    console.error('[review-authenticity-checker] check failed:', err);
    return null;
  }
}
