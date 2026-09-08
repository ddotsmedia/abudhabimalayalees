import { z } from 'zod';
import { isAiConfigured, AI_MODEL } from './profile-optimizer';

// Advanced Business Registration Form, round 2 — task's own
// `business.suggestBusinessCategory(name)` worked example ("Restaurant
// detected (92% confidence) -> Food & Beverage > Restaurant > Italian").
// Deliberately a NEW, separate lib from the pre-existing
// `business-category-suggester.ts`'s `suggestBusinessCategory` (note:
// that file's own exported function is named `suggestBusinessCategory`
// too, but is wired to the tRPC procedure `suggestCategory` — see
// businesses.ts) — that one classifies against the flat legacy
// `BUSINESS_CATEGORY_VALUES` enum (14 values, no tree); this one
// classifies against the genuinely new hierarchical `business_categories`
// taxonomy (see business-categories.ts's own header comment for why
// both now exist side by side). Same raw-fetch-to-Claude-Haiku pattern,
// same graceful-null-on-failure contract as every other AI lib in this
// app.
export type CategoryLeaf = { id: string; path: string };

export type BusinessCategoryTreeSuggestion = { categoryId: string; category: string; path: string; confidence: number };

const MAX_TOKENS = 256;

function buildPrompt(name: string, leaves: CategoryLeaf[]): string {
  const options = leaves.map((l) => l.path).join('\n');
  return `A UAE business is named "${name}". Classify it into exactly ONE of these categories (respond with the exact path text, copied verbatim):
${options}

Respond with ONLY a JSON object matching this exact shape, no other text:
{"path":"the exact path copied from the list above","confidence":a number 0-100 for how confident you are}`;
}

const schema = z.object({
  path: z.string(),
  confidence: z.number().min(0).max(100),
});

// `leaves` is supplied by the caller (businesses.ts, which already has
// a `ctx.db` to fetch the live tree from) rather than queried here —
// same "lib stays DB-agnostic, router does the fetch" separation this
// app already uses for `buildProfileSnapshot`/`generateProfileSuggestions`
// in profile-optimizer.ts.
export async function suggestBusinessCategoryFromTree(name: string, leaves: CategoryLeaf[]): Promise<BusinessCategoryTreeSuggestion | null> {
  if (!isAiConfigured() || leaves.length === 0) return null;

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
        messages: [{ role: 'user', content: buildPrompt(name, leaves) }],
      }),
    });

    if (!res.ok) {
      console.error(`[business-category-tree-suggester] Anthropic API returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    const jsonText = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    const parsed = schema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) {
      console.error('[business-category-tree-suggester] Claude response failed schema validation:', parsed.error.message);
      return null;
    }

    // The model is instructed to copy a path verbatim, but nothing
    // guarantees it did — a hallucinated/reworded path degrades to
    // `null` (the caller falls back to manual tree browsing) rather
    // than trusting an unmatched string.
    const match = leaves.find((l) => l.path === parsed.data.path);
    if (!match) {
      console.error('[business-category-tree-suggester] Claude returned a path not in the supplied list:', parsed.data.path);
      return null;
    }

    return { categoryId: match.id, category: match.path.split(' > ').pop()!, path: match.path, confidence: parsed.data.confidence };
  } catch (err) {
    console.error('[business-category-tree-suggester] suggestion failed:', err);
    return null;
  }
}
