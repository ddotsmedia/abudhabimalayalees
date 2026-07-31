import { z } from 'zod';
import { isAiConfigured, AI_MODEL } from './profile-optimizer';

// Advanced Business Registration Form, round 2 — Step 2's "Get AI
// description" button, `business.generateBusinessDescription(category,
// name)`. Genuinely new lib (no existing business-description
// generator anywhere — confirmed via a full `src/lib/ai` grep before
// writing this). Same raw-fetch-to-Claude-Haiku pattern, same
// graceful-null-on-failure contract as every other AI lib in this app.
// `category` is a free-text label (the caller passes whatever category
// the user has picked — a flat enum label or a tree leaf/path string —
// this lib has no opinion on which taxonomy it came from) rather than
// a typed enum, since both `BUSINESS_CATEGORY_VALUES` and the new
// hierarchical tree need to be able to call this without this file
// depending on either schema.
const MAX_TOKENS = 300;
// businesses.description is capped at 4000 chars server-side
// (registerBusiness/updateMyBusiness) and this task's own Step 2 spec
// caps the description textarea itself at 500 — the AI is instructed
// to stay well under that so a user accepting the suggestion as-is
// never needs to trim it first.
const MAX_DESCRIPTION_CHARS = 500;

function buildPrompt(category: string, name: string): string {
  return `Write a compelling, professional business directory description for a UAE business named "${name}" in the "${category}" category. 2-3 sentences, no more than ${MAX_DESCRIPTION_CHARS} characters, no marketing hyperbole/emojis, written in third person as if describing the business to a potential customer browsing a directory.

Respond with ONLY a JSON object matching this exact shape, no other text:
{"description":"the generated description text"}`;
}

const schema = z.object({
  description: z.string().trim().min(1).max(MAX_DESCRIPTION_CHARS),
});

export async function generateBusinessDescription(category: string, name: string): Promise<string | null> {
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
        messages: [{ role: 'user', content: buildPrompt(category, name) }],
      }),
    });

    if (!res.ok) {
      console.error(`[business-description-generator] Anthropic API returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    const jsonText = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    const parsed = schema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) {
      // A description that overruns the cap fails schema validation
      // rather than being silently truncated mid-sentence — same
      // "degrade to null, caller falls back to manual entry" contract
      // as every other AI lib here, not a partial/garbled auto-fill.
      console.error('[business-description-generator] Claude response failed schema validation:', parsed.error.message);
      return null;
    }

    return parsed.data.description;
  } catch (err) {
    console.error('[business-description-generator] generation failed:', err);
    return null;
  }
}
