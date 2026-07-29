import { z } from 'zod';
import { isAiConfigured, AI_MODEL } from './profile-optimizer';
import type { LinkedInImportSuggestions } from '@/server/db/schema/profile-imports';

// Advanced Security Phase 4, re-prompted — Feature 2. Reuses profile-
// optimizer.ts's own AI_MODEL/isAiConfigured, same "one source of truth
// for the model id" reasoning career-path.ts already established.
export { isAiConfigured, AI_MODEL };

const MAX_TOKENS = 1024;

export type LinkedInProfileSnapshot = {
  linkedinUrl: string;
  occupation: string | null;
  company: string | null;
  professionalSummary: string | null;
  skillNames: string[];
};

// Task's own literal prompt, filled in with the URL and the member's
// current profile — Claude has no real ability to browse/fetch the
// LinkedIn URL itself (no tool access in this raw-fetch integration, see
// BLOCKERS.md), so this is a "suggest plausible profile improvements
// given the URL and current data" prompt, not an actual scrape. Same
// disclosed-limitation shape as ocr.ts's regex heuristic — the feature
// is real, the literal "parse this LinkedIn URL" premise is not.
function buildPrompt(profile: LinkedInProfileSnapshot): string {
  const profileData = {
    linkedinUrl: profile.linkedinUrl,
    currentOccupation: profile.occupation || 'not specified',
    currentCompany: profile.company || 'not specified',
    currentSummary: profile.professionalSummary || 'not specified',
    currentSkills: profile.skillNames.length > 0 ? profile.skillNames : ['none listed'],
  };

  return `A member wants to import/improve their community profile based on their LinkedIn profile at ${profile.linkedinUrl}. Generate profile improvement suggestions based on their current profile data below (you cannot browse the URL itself — infer sensible improvements from what's given and common patterns for a professional at this level).

Current profile: ${JSON.stringify(profileData)}

Respond with ONLY a JSON object matching this exact shape, no other text:
{"profile_summary_suggestion":"a improved 1-2 sentence professional summary","skill_additions":["skill1","skill2"],"timeline_suggestions":[{"title":"role title","company":"company name","description":"1 sentence"}],"missing_info":["a field or detail worth adding"],"improvement_priority":"the single highest-impact next step, 1 sentence"}

Return at most 5 skill_additions, at most 3 timeline_suggestions, at most 4 missing_info items.`;
}

const linkedinImportSchema = z.object({
  profile_summary_suggestion: z.string().trim().min(1).max(500),
  skill_additions: z.array(z.string().trim().min(1).max(100)).max(5),
  timeline_suggestions: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        company: z.string().trim().min(1).max(120),
        description: z.string().trim().min(1).max(300),
      })
    )
    .max(3),
  missing_info: z.array(z.string().trim().min(1).max(200)).max(4),
  improvement_priority: z.string().trim().min(1).max(300),
});

// Same graceful-failure contract as generateCareerSuggestions/
// generateProfileSuggestions — unconfigured key, non-2xx, or a reply
// that fails validation all degrade to `null`.
export async function generateLinkedInImportSuggestions(profile: LinkedInProfileSnapshot): Promise<LinkedInImportSuggestions | null> {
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
        messages: [{ role: 'user', content: buildPrompt(profile) }],
      }),
    });

    if (!res.ok) {
      console.error(`[linkedin-import] Anthropic API returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    const jsonText = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    const parsed = linkedinImportSchema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) {
      console.error('[linkedin-import] Claude response failed schema validation:', parsed.error.message);
      return null;
    }

    return {
      profileSummarySuggestion: parsed.data.profile_summary_suggestion,
      skillAdditions: parsed.data.skill_additions,
      timelineSuggestions: parsed.data.timeline_suggestions,
      missingInfo: parsed.data.missing_info,
      improvementPriority: parsed.data.improvement_priority,
    };
  } catch (err) {
    console.error('[linkedin-import] generation failed:', err);
    return null;
  }
}
