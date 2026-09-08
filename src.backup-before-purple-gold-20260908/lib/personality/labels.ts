import type { WorkStyle, CommunicationStyle } from './questions';

// Profile Enhancement Phase 2.4 task 5 — shared label/description/icon
// text for the results page and the /directory/[id] badge, same
// "one place so text can't drift" precedent as career-level.ts.
export const WORK_STYLE_LABELS: Record<WorkStyle, string> = {
  leader: 'Leader',
  collaborator: 'Collaborator',
  innovator: 'Innovator',
  analyst: 'Analyst',
  supporter: 'Supporter',
};

export const WORK_STYLE_DESCRIPTIONS: Record<WorkStyle, string> = {
  leader: 'You naturally take charge, set direction, and help others move confidently toward a shared goal.',
  collaborator: 'You do your best work with others — building on ideas together and keeping the team aligned.',
  innovator: "You're energized by new ideas and unconventional approaches, always looking for a better way.",
  analyst: 'You bring rigor and clarity, digging into details and reasoning carefully before acting.',
  supporter: 'You keep things running by quietly helping others succeed, with patience and reliability.',
};

// Icon NAMES, not components — this lib stays framework-agnostic
// (server-usable); the UI layer (personality-icon.tsx) maps these to
// real lucide-react components.
export const WORK_STYLE_ICON_NAMES: Record<WorkStyle, string> = {
  leader: 'Crown',
  collaborator: 'Users',
  innovator: 'Lightbulb',
  analyst: 'BarChart3',
  supporter: 'HeartHandshake',
};

export const COMMUNICATION_STYLE_LABELS: Record<CommunicationStyle, string> = {
  direct: 'Direct',
  diplomatic: 'Diplomatic',
  analytical: 'Analytical',
  expressive: 'Expressive',
};

// The adjective half of the combined "[Adjective] [Work Style Noun]"
// personality type title (e.g. "Analytical Leader", "Expressive
// Innovator") — task 6's own worked example, "Innovative Leader," isn't
// literally reproducible (there's no dimension named "innovative"; the
// closest real combination is workStyle=innovator paired with some
// communication style), so this builds the same *shape* of title from
// the two real dimensions instead of hardcoding the brief's exact
// string. See BLOCKERS.md.
export const COMMUNICATION_STYLE_ADJECTIVES: Record<CommunicationStyle, string> = {
  direct: 'Decisive',
  diplomatic: 'Diplomatic',
  analytical: 'Analytical',
  expressive: 'Expressive',
};

export function buildPersonalityTypeTitle(workStyle: WorkStyle, communicationStyle: CommunicationStyle): string {
  return `${COMMUNICATION_STYLE_ADJECTIVES[communicationStyle]} ${WORK_STYLE_LABELS[workStyle]}`;
}
