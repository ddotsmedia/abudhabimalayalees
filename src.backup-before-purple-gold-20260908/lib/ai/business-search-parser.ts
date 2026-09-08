import { z } from 'zod';
import { isAiConfigured, AI_MODEL } from './profile-optimizer';
import { BUSINESS_CATEGORY_VALUES } from '@/server/db/schema/enums';
import { AMENITY_VALUES } from '@/lib/business-amenities';

// Advanced Business Directory Listing Page — Feature 1's "AI understands
// intent, location, category, time" natural-language search. Reuses
// profile-optimizer.ts's own AI_MODEL/isAiConfigured, same "one source
// of truth for the model id" convention every other AI feature in this
// app follows. Semantic "vibe" search (task's own "cozy, modern,
// luxury") has no backing signal on `businesses` to filter against (no
// atmosphere/vibe column exists anywhere in this schema) — returned as
// free-text keywords folded into the plain search query instead of a
// fabricated filter, same "don't invent a column that doesn't exist"
// posture as every other AI feature's own disclosed gaps.
export { isAiConfigured, AI_MODEL };

const MAX_TOKENS = 512;

export type ParsedBusinessQuery = {
  category: (typeof BUSINESS_CATEGORY_VALUES)[number] | null;
  keywords: string;
  openNow: boolean;
  amenities: string[];
  minRating: number | null;
};

function buildPrompt(query: string): string {
  return `Parse this business-search query into structured filters: "${query}"

The business categories available are exactly: ${BUSINESS_CATEGORY_VALUES.join(', ')}.
The amenities available are exactly: ${AMENITY_VALUES.join(', ')}.

Respond with ONLY a JSON object matching this exact shape, no other text:
{"category":"one of the categories above, or null if none clearly matches","keywords":"remaining descriptive words (cuisine, vibe, business name hints) with category/time/amenity words removed","openNow":true or false (true only if the query implies right now, e.g. \"open now\", \"near me right now\"),"amenities":["any of the amenities above the query implies, e.g. delivery/wifi/parking"],"minRating":a number 1-5 if the query implies a quality bar (e.g. \"best\", \"top rated\" -> 4), else null}`;
}

const schema = z.object({
  category: z.enum(BUSINESS_CATEGORY_VALUES).nullable(),
  keywords: z.string().trim().max(200),
  openNow: z.boolean(),
  amenities: z.array(z.enum(AMENITY_VALUES)).max(AMENITY_VALUES.length),
  minRating: z.number().min(1).max(5).nullable(),
});

// Same graceful-failure contract as every other AI lib in this app —
// unconfigured key, non-2xx, or a reply that fails validation all
// degrade to `null` so the caller falls back to treating the raw query
// as a plain keyword search rather than throwing.
export async function parseBusinessSearchQuery(query: string): Promise<ParsedBusinessQuery | null> {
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
        messages: [{ role: 'user', content: buildPrompt(query) }],
      }),
    });

    if (!res.ok) {
      console.error(`[business-search-parser] Anthropic API returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    const jsonText = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    const parsed = schema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) {
      console.error('[business-search-parser] Claude response failed schema validation:', parsed.error.message);
      return null;
    }

    return parsed.data;
  } catch (err) {
    console.error('[business-search-parser] parse failed:', err);
    return null;
  }
}
