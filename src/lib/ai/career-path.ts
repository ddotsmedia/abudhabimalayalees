import { z } from 'zod';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';
import { isAiConfigured, AI_MODEL } from './profile-optimizer';
import type { SuggestedCareerRole, CareerSkillGap } from '@/server/db/schema/career-suggestions';

// Hyper-Personalization Phase 3.4 — reuses profile-optimizer.ts's own
// `isAiConfigured`/`AI_MODEL` rather than a second hardcoded copy, same
// "one source of truth for the model id" reasoning profile-summary.ts
// (Profile Enhancement Phase 1.2) already established.
export { isAiConfigured, AI_MODEL };

const MAX_TOKENS = 1024;

export type CareerProfileSnapshot = {
  occupation: string | null;
  careerLevel: CareerLevel | null;
  experience: string | null;
  skillNames: string[];
};

export type CareerSuggestions = {
  suggestedRoles: SuggestedCareerRole[];
  skillGaps: CareerSkillGap[];
  actionPlan: string;
};

// Task 2's own literal prompt instruction, filled in with the real
// profile fields it names (occupation, skills, experience, career_level)
// — same "instruct + parse/validate" contract as profile-optimizer.ts's
// buildPrompt, since Anthropic's Messages API has no dedicated JSON mode.
function buildPrompt(profile: CareerProfileSnapshot): string {
  const profileData = {
    occupation: profile.occupation || 'not specified',
    careerLevel: profile.careerLevel ? CAREER_LEVEL_LABELS[profile.careerLevel] : 'not specified',
    experience: profile.experience || 'not specified',
    skills: profile.skillNames.length > 0 ? profile.skillNames : ['none listed'],
  };

  return `Based on this professional profile, suggest 3 realistic career progression paths with required skills for each. Identify skill gaps and recommend actions.

Profile: ${JSON.stringify(profileData)}

Respond with ONLY a JSON object matching this exact shape, no other text:
{"suggestedRoles":[{"title":"role title","description":"1-2 sentence description of this path","requiredSkills":["skill1","skill2"],"timeline":"realistic timeframe, e.g. '1-2 years'","growthPotential":"high|medium|low","salaryRange":"realistic UAE monthly salary range for this role, e.g. 'AED 12,000-18,000/month', or null if you can't estimate one"}],"skillGaps":[{"skill":"skill name","importance":"critical|high|medium","learningResources":["a concrete resource or course type, e.g. 'PMP certification'"],"whyItMatters":"1 sentence on why this skill matters for the suggested paths"}],"actionPlan":"3-5 concrete next steps as a markdown bulleted list (lines starting with '- ')"}

Return exactly 3 suggestedRoles, ordered by how attainable they are from the current profile. Return at most 6 skillGaps, ordered by importance (critical first).`;
}

const careerSuggestionsSchema = z.object({
  suggestedRoles: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        description: z.string().trim().min(1).max(500),
        requiredSkills: z.array(z.string().trim().min(1).max(100)).min(1).max(10),
        timeline: z.string().trim().min(1).max(60),
        growthPotential: z.enum(['high', 'medium', 'low']).nullable().optional(),
        salaryRange: z.string().trim().min(1).max(80).nullable().optional(),
      })
    )
    .min(1)
    .max(3),
  skillGaps: z
    .array(
      z.object({
        skill: z.string().trim().min(1).max(100),
        importance: z.enum(['critical', 'high', 'medium']),
        learningResources: z.array(z.string().trim().min(1).max(200)).min(1).max(5),
        whyItMatters: z.string().trim().min(1).max(300).nullable().optional(),
      })
    )
    .max(6),
  actionPlan: z.string().trim().min(1).max(2000),
});

// Same graceful-failure contract as generateProfileSuggestions/
// generateProfileSummary — an unconfigured key, a non-2xx response, or a
// reply that fails validation all degrade to `null` rather than
// throwing, so the caller can surface a "couldn't generate right now"
// state instead of a crash.
export async function generateCareerSuggestions(profile: CareerProfileSnapshot): Promise<CareerSuggestions | null> {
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
      console.error(`[career-path] Anthropic API returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? '';
    // Cheap defensive cleanup, same reasoning as profile-optimizer.ts's
    // markdown-fence strip — the model is instructed to return bare JSON
    // but sometimes wraps it in a code fence anyway.
    const jsonText = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    const parsed = careerSuggestionsSchema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) {
      console.error('[career-path] Claude response failed schema validation:', parsed.error.message);
      return null;
    }

    return parsed.data;
  } catch (err) {
    console.error('[career-path] generation failed:', err);
    return null;
  }
}
