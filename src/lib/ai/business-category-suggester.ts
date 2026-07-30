import { z } from 'zod';
import { isAiConfigured, AI_MODEL } from './profile-optimizer';
import { BUSINESS_CATEGORY_VALUES } from '@/server/db/schema/enums';

// Advanced Business Registration Form — Step 1's "AI category
// suggestion... 'Restaurant detected -> Food & Beverage > Restaurant'."
// This schema's own `businesses.category` has no "Food & Beverage >"
// parent tier (see BUSINESS_CATEGORY_VALUES's own comment — it's a flat
// 14-value enum, not a tree), so the suggestion is just the flat
// category itself, not the two-level path the task's own worked
// example shows. Same raw-fetch-to-Claude-Haiku pattern as every other
// AI lib in this app (business-search-parser.ts/linkedin-import.ts) —
// reuses `AI_MODEL`/`isAiConfigured` rather than a new model constant.
export { isAiConfigured };

const MAX_TOKENS = 256;

export type BusinessCategorySuggestion = { category: (typeof BUSINESS_CATEGORY_VALUES)[number]; confidence: number };

function buildPrompt(name: string): string {
  return `A UAE business is named "${name}". Classify it into exactly one of these categories: ${BUSINESS_CATEGORY_VALUES.join(', ')}.

Respond with ONLY a JSON object matching this exact shape, no other text:
{"category":"one of the categories above","confidence":a number 0-100 for how confident you are}`;
}

const schema = z.object({
  category: z.enum(BUSINESS_CATEGORY_VALUES),
  confidence: z.number().min(0).max(100),
});

// Same graceful-failure contract as every other AI lib in this app —
// unconfigured key, non-2xx, or a reply that fails validation all
// degrade to `null` so the caller falls back to the plain category
// dropdown with nothing pre-selected.
export async function suggestBusinessCategory(name: string): Promise<BusinessCategorySuggestion | null> {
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
        messages: [{ role: 'user', content: buildPrompt(name) }],
      }),
    });

    if (!res.ok) {
      console.error(`[business-category-suggester] Anthropic API returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    const jsonText = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    const parsed = schema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) {
      console.error('[business-category-suggester] Claude response failed schema validation:', parsed.error.message);
      return null;
    }

    return parsed.data;
  } catch (err) {
    console.error('[business-category-suggester] suggestion failed:', err);
    return null;
  }
}
