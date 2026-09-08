import { buildPersonalityTypeTitle } from '@/lib/personality/labels';
import type { WorkStyle, CommunicationStyle } from '@/lib/personality/questions';

// Profile Enhancement Phase 2.7 task 2 — the task's own literal field
// list. `personality type` uses the same "[Adjective] [Work Style Noun]"
// title Registration Phase 2.4's badge already shows on /directory/[id]
// (e.g. "Analytical Leader"), not the raw enum values, since that title
// is the real human-readable signal a member's personality contributes.
export type ProfileTextInput = {
  name: string;
  occupation: string | null;
  company: string | null;
  skillNames: string[];
  bio: string | null;
  professionalSummary: string | null;
  personality: { workStyle: WorkStyle; communicationStyle: CommunicationStyle } | null;
};

export function buildProfileText(input: ProfileTextInput): string {
  const personalityTitle = input.personality ? buildPersonalityTypeTitle(input.personality.workStyle, input.personality.communicationStyle) : null;

  return [input.name, input.occupation, input.company, ...input.skillNames, input.bio, input.professionalSummary, personalityTitle]
    .filter((part): part is string => !!part && part.trim().length > 0)
    .join(' ');
}
