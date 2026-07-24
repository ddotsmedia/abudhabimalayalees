import { z } from 'zod';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';
import { isAiConfigured, AI_MODEL } from './profile-optimizer';

const MAX_TOKENS = 300;

export type SummaryInput = {
  careerLevel: CareerLevel | null;
  occupation: string | null;
  company: string | null;
  skillNames: string[];
};

// Task 2's own literal template. "industry" is approximated from
// occupation (this schema has no separate industry field — same
// substitution SEO Phase 5.3 made for a missing `category` field on
// members) and falls back to company, then a generic phrase when the
// member has set neither yet.
function buildSummaryPrompt(input: SummaryInput): string {
  const levelLabel = input.careerLevel ? CAREER_LEVEL_LABELS[input.careerLevel] : 'early-career';
  const industry = input.occupation || input.company || 'their field';
  const skillsText = input.skillNames.length > 0 ? input.skillNames.join(', ') : 'a broad professional skill set';

  return `Create a professional 2-3 sentence summary for a ${levelLabel} professional in ${industry} with skills: ${skillsText}. Make it compelling and authentic.

Tone: professional but approachable, industry-appropriate. Keep it to 50-80 words.

Respond with ONLY the summary text — no quotes, no preamble, no markdown, no labels.`;
}

// Capped to match members.professionalSummary's own 500-char zod limit
// (updateCompleteProfile, members.ts) — a reply that fails this check
// degrades to null (task 5's fallback) rather than being accepted here
// and only failing later when the member tries to save it.
const summarySchema = z.string().trim().min(20).max(500);

// Same graceful-failure contract as generateProfileSuggestions in
// profile-optimizer.ts — an unconfigured key, a non-2xx response, or a
// reply that fails validation all degrade to `null` rather than
// throwing, so the caller can render task 5's "blank + Generate Summary
// button" fallback instead of a crash.
export async function generateProfileSummary(input: SummaryInput): Promise<string | null> {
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
        messages: [{ role: 'user', content: buildSummaryPrompt(input) }],
      }),
    });

    if (!res.ok) {
      console.error(`[profile-summary] Anthropic API returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    // Cheap defensive cleanup, same reasoning as profile-optimizer.ts's
    // markdown-fence strip — the model is instructed to return bare
    // text but sometimes wraps it in quotes anyway.
    const cleaned = text.trim().replace(/^["'“]+|["'”]+$/g, '');
    const parsed = summarySchema.safeParse(cleaned);
    if (!parsed.success) {
      console.error('[profile-summary] Claude response failed validation:', parsed.error.message);
      return null;
    }

    return parsed.data;
  } catch (err) {
    console.error('[profile-summary] generation failed:', err);
    return null;
  }
}
