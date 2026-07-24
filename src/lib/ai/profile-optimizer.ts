import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';
import type { ProfileSuggestion, ProfileSuggestionField } from '@/server/db/schema/profile-ai-suggestions';
import type { db as Db } from '@/server/db';
import { members, memberSkills, skills, socialLinks } from '@/server/db/schema';

// Profile Enhancement Phase 1.1 — session rule "Haiku default AI" means
// this app's model choice, not a UI label. A raw `fetch` against
// Anthropic's Messages API rather than the `@anthropic-ai/sdk` package —
// same reasoning geo.ts (Registration Phase 7.2) gave for calling Google
// Places directly: one endpoint, one call shape, a whole SDK dependency
// buys nothing a fetch call + zod validation doesn't already cover.
// Exported so Profile Enhancement Phase 1.2's profile-summary.ts reuses the
// exact same model id instead of a second hardcoded copy that could drift.
export const AI_MODEL = 'claude-haiku-4-5-20251001';
const MAX_TOKENS = 1024;

export function isAiConfigured(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

export type ProfileSnapshot = {
  name: string;
  occupation: string | null;
  company: string | null;
  careerLevel: CareerLevel | null;
  professionalSummary: string | null;
  bio: string | null;
  interestsAreas: string | null;
  photo: string | null;
  skillNames: string[];
  socialPlatforms: string[];
};

// Task 2's own analysis list, read straight off the real fields this
// snapshot carries — "weak description" covers both `bio` and
// `professionalSummary` since either can be empty/thin depending on
// which onboarding step a member actually completed.
function describeGaps(profile: ProfileSnapshot): string[] {
  const gaps: string[] = [];
  if (!profile.photo) gaps.push('no profile photo');
  if (!profile.professionalSummary?.trim() && !profile.bio?.trim()) gaps.push('no professional summary or bio');
  else if ((profile.professionalSummary?.trim().length ?? 0) < 40 && (profile.bio?.trim().length ?? 0) < 40) {
    gaps.push('summary/bio is very short');
  }
  if (profile.skillNames.length === 0) gaps.push('no skills listed');
  if (profile.socialPlatforms.length === 0) gaps.push('no social links');
  if (!profile.interestsAreas?.trim()) gaps.push('no stated interests/areas');
  return gaps;
}

// Task 3's own prompt template, filled in with the real profile snapshot
// and instructed to answer as strict JSON — Anthropic's Messages API has
// no separate "JSON mode" flag (unlike some other providers), so the
// instruction + a parse/validate step is what enforces the shape.
function buildPrompt(profile: ProfileSnapshot): string {
  const industryOrRole = profile.occupation || 'their professional field';
  const gaps = describeGaps(profile);
  const profileData = {
    name: profile.name,
    occupation: profile.occupation,
    company: profile.company,
    careerLevel: profile.careerLevel ? CAREER_LEVEL_LABELS[profile.careerLevel] : null,
    professionalSummary: profile.professionalSummary,
    bio: profile.bio,
    interestsAreas: profile.interestsAreas,
    hasPhoto: !!profile.photo,
    skills: profile.skillNames,
    socialPlatforms: profile.socialPlatforms,
  };

  return `Analyze this professional profile: ${JSON.stringify(profileData)}. Known gaps: ${gaps.join('; ') || 'none obvious'}. Suggest 2-3 specific improvements to make it more compelling for ${industryOrRole}. Be concise.

Respond with ONLY a JSON object matching this exact shape, no other text:
{"suggestions":[{"field":"professionalSummary|bio|interestsAreas|skills|photo|socialLinks","title":"short title","message":"1-2 sentence explanation of why this helps","suggestedText":"a ready-to-use replacement value for the field, or null if the field isn't free text (skills/photo/socialLinks)"}]}

Return at most 3 suggestions, ordered by impact.`;
}

const claudeSuggestionSchema = z.object({
  suggestions: z
    .array(
      z.object({
        field: z.enum(['professionalSummary', 'bio', 'interestsAreas', 'skills', 'photo', 'socialLinks']),
        title: z.string().trim().min(1).max(120),
        message: z.string().trim().min(1).max(500),
        suggestedText: z.string().trim().min(1).max(1000).nullable(),
      })
    )
    .min(1)
    .max(5),
});

// Task 4's "Apply Suggestion... auto-fills recommended text" only really
// applies to `bio` — the one free-text field this codebase's own
// /profile page (where this feature's card lives, see BLOCKERS.md)
// actually renders an editable input for. `professionalSummary`/
// `interestsAreas` are real member columns but are only ever edited on
// the separate /complete-profile onboarding flow (Registration Phase
// 2.1) — auto-filling them from /profile would write a value the member
// has no way to see reflected on the page they're looking at. Those two,
// plus skills/photo/socialLinks, still get analyzed and suggested
// (task 2's full list) but surface as a "go edit this" link instead of a
// direct write; only `bio` ever carries a non-null suggestedText.
const AUTO_FILLABLE_FIELDS = new Set<ProfileSuggestionField>(['bio']);

// Shared between profile.getProfileOptimizationSuggestions and the weekly
// BullMQ job so both build the exact same snapshot shape from a member
// row — same "one function, two callers" reasoning as profile-
// completeness.ts's computeCompletenessScore.
export async function buildProfileSnapshot(db: typeof Db, memberId: string): Promise<ProfileSnapshot | null> {
  const [memberRow] = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
  if (!memberRow) return null;

  const skillRows = await db
    .select({ name: skills.name })
    .from(memberSkills)
    .innerJoin(skills, eq(memberSkills.skillId, skills.id))
    .where(eq(memberSkills.memberId, memberId));

  const socialRows = await db.select({ platform: socialLinks.platform }).from(socialLinks).where(eq(socialLinks.memberId, memberId));

  return {
    name: memberRow.name,
    occupation: memberRow.occupation,
    company: memberRow.company,
    careerLevel: memberRow.careerLevel,
    professionalSummary: memberRow.professionalSummary,
    bio: memberRow.bio,
    interestsAreas: memberRow.interestsAreas,
    photo: memberRow.photo,
    skillNames: skillRows.map((r) => r.name),
    socialPlatforms: socialRows.map((r) => r.platform),
  };
}

// Task 1's own "returns array of suggestions (max 3-5)" — a live call
// failure (network, bad key, malformed JSON back from the model)
// degrades to an empty array rather than throwing, same graceful-failure
// contract as geo.ts's autocompletePlaces. Caller decides what "empty"
// means (unconfigured vs. genuinely-tried-and-got-nothing) via
// isAiConfigured().
export async function generateProfileSuggestions(profile: ProfileSnapshot): Promise<ProfileSuggestion[]> {
  if (!isAiConfigured()) return [];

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
        messages: [{ role: 'user', content: buildPrompt(profile) }],
      }),
    });

    if (!res.ok) {
      console.error(`[profile-optimizer] Anthropic API returned ${res.status}`);
      return [];
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    // Strip a markdown code fence if the model wraps its JSON in one
    // despite the "ONLY a JSON object" instruction — cheap defensive
    // parsing, no reason to fail an otherwise-valid response over it.
    const jsonText = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    const parsed = claudeSuggestionSchema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) {
      console.error('[profile-optimizer] Claude response failed schema validation:', parsed.error.message);
      return [];
    }

    return parsed.data.suggestions.slice(0, 5).map((s) => ({
      id: randomUUID(),
      field: s.field,
      title: s.title,
      message: s.message,
      suggestedText: AUTO_FILLABLE_FIELDS.has(s.field) ? s.suggestedText : null,
      applied: false,
    }));
  } catch (err) {
    console.error('[profile-optimizer] generation failed:', err);
    return [];
  }
}
