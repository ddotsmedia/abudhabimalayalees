import type { WORK_STYLE_VALUES, COMMUNICATION_STYLE_VALUES } from '@/server/db/schema/enums';

export type WorkStyle = (typeof WORK_STYLE_VALUES)[number];
export type CommunicationStyle = (typeof COMMUNICATION_STYLE_VALUES)[number];

export type QuizCategory = 'work_preference' | 'communication' | 'values';

// Profile Enhancement Phase 2.4 task 2 — 15 questions (5 work
// preferences / 5 communication style / 5 core values), 4 options each.
// `strengths` is only ever set on `work_preference` options (2 tags
// each) — src/lib/personality/scoring.ts tallies strengths from those 5
// answers only, since "strengths" reads most naturally as a facet of
// *how you work*, not of communication or values. Every
// `work_preference`/`communication` option is tagged with exactly one
// of its dimension's enum values; every `values` option is tagged with
// one free-text value label from a fixed 8-label set used consistently
// across all 5 values questions (not a DB enum — `personality_profiles.
// values` is jsonb, see that table's own comment for why).
export type QuizOption = {
  key: 'a' | 'b' | 'c' | 'd';
  label: string;
  workStyle?: WorkStyle;
  communicationStyle?: CommunicationStyle;
  value?: string;
  strengths?: [string, string];
};

export type QuizQuestion = {
  id: string;
  category: QuizCategory;
  question: string;
  options: QuizOption[];
};

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // --- Work preferences (5) — each question deliberately omits one of
  // the 5 work styles so every style appears in exactly 4 of 5
  // questions, a balanced spread rather than all 5 crammed into every
  // 4-option question.
  {
    id: 'wp1',
    category: 'work_preference',
    question: 'When starting a new project, you typically…',
    options: [
      { key: 'a', label: 'Bring everyone together to plan as a group', workStyle: 'collaborator', strengths: ['Teamwork', 'Empathy'] },
      { key: 'b', label: 'Pitch a bold, unconventional approach', workStyle: 'innovator', strengths: ['Creativity', 'Adaptability'] },
      { key: 'c', label: 'Research the details thoroughly before acting', workStyle: 'analyst', strengths: ['Attention to Detail', 'Critical Thinking'] },
      { key: 'd', label: 'Quietly make sure everyone has what they need to start', workStyle: 'supporter', strengths: ['Empathy', 'Reliability'] },
    ],
  },
  {
    id: 'wp2',
    category: 'work_preference',
    question: 'Your ideal role on a team is…',
    options: [
      { key: 'a', label: 'The one who makes the final call', workStyle: 'leader', strengths: ['Decisiveness', 'Vision'] },
      { key: 'b', label: 'The one who challenges the status quo with new ideas', workStyle: 'innovator', strengths: ['Creativity', 'Initiative'] },
      { key: 'c', label: 'The one who keeps everyone organized and on track', workStyle: 'analyst', strengths: ['Organization', 'Attention to Detail'] },
      { key: 'd', label: 'The one who makes sure everyone feels heard and supported', workStyle: 'supporter', strengths: ['Empathy', 'Patience'] },
    ],
  },
  {
    id: 'wp3',
    category: 'work_preference',
    question: 'When a teammate is struggling, you…',
    options: [
      { key: 'a', label: 'Step up and take charge of getting it sorted', workStyle: 'leader', strengths: ['Decisiveness', 'Initiative'] },
      { key: 'b', label: 'Rally the group to pitch in together', workStyle: 'collaborator', strengths: ['Teamwork', 'Communication'] },
      { key: 'c', label: "Dig into what went wrong so it doesn't happen again", workStyle: 'analyst', strengths: ['Critical Thinking', 'Problem-Solving'] },
      { key: 'd', label: 'Quietly step in and help them get it done', workStyle: 'supporter', strengths: ['Reliability', 'Patience'] },
    ],
  },
  {
    id: 'wp4',
    category: 'work_preference',
    question: "You feel most energized at work when you're…",
    options: [
      { key: 'a', label: 'Leading a team toward a shared goal', workStyle: 'leader', strengths: ['Vision', 'Decisiveness'] },
      { key: 'b', label: 'Working closely with others toward a common goal', workStyle: 'collaborator', strengths: ['Teamwork', 'Communication'] },
      { key: 'c', label: 'Inventing or building something new', workStyle: 'innovator', strengths: ['Creativity', 'Adaptability'] },
      { key: 'd', label: 'Helping a colleague succeed', workStyle: 'supporter', strengths: ['Empathy', 'Reliability'] },
    ],
  },
  {
    id: 'wp5',
    category: 'work_preference',
    question: "In a group brainstorm, you're usually the one who…",
    options: [
      { key: 'a', label: 'Keeps the discussion focused and moving', workStyle: 'leader', strengths: ['Decisiveness', 'Vision'] },
      { key: 'b', label: "Builds on everyone else's ideas", workStyle: 'collaborator', strengths: ['Communication', 'Teamwork'] },
      { key: 'c', label: 'Throws out the boldest, most original idea', workStyle: 'innovator', strengths: ['Creativity', 'Initiative'] },
      { key: 'd', label: 'Asks the sharp follow-up questions that test the idea', workStyle: 'analyst', strengths: ['Critical Thinking', 'Problem-Solving'] },
    ],
  },

  // --- Communication style (5) — every question covers all 4 styles.
  {
    id: 'cs1',
    category: 'communication',
    question: "When you disagree with a colleague's idea, you…",
    options: [
      { key: 'a', label: 'Say directly that you disagree and why', communicationStyle: 'direct' },
      { key: 'b', label: 'Gently raise your concerns to avoid conflict', communicationStyle: 'diplomatic' },
      { key: 'c', label: 'Lay out the data or reasoning behind your view', communicationStyle: 'analytical' },
      { key: 'd', label: 'Share your reaction openly and passionately', communicationStyle: 'expressive' },
    ],
  },
  {
    id: 'cs2',
    category: 'communication',
    question: 'In a meeting, you tend to…',
    options: [
      { key: 'a', label: 'Get straight to the point', communicationStyle: 'direct' },
      { key: 'b', label: 'Read the room and choose your words carefully', communicationStyle: 'diplomatic' },
      { key: 'c', label: 'Ask clarifying, detail-oriented questions', communicationStyle: 'analytical' },
      { key: 'd', label: 'Speak with energy and enthusiasm', communicationStyle: 'expressive' },
    ],
  },
  {
    id: 'cs3',
    category: 'communication',
    question: 'When giving feedback, you…',
    options: [
      { key: 'a', label: 'Say exactly what needs to change', communicationStyle: 'direct' },
      { key: 'b', label: 'Frame it carefully to keep things positive', communicationStyle: 'diplomatic' },
      { key: 'c', label: 'Back it up with specific examples and evidence', communicationStyle: 'analytical' },
      { key: 'd', label: 'Focus on how it made you feel and why it matters', communicationStyle: 'expressive' },
    ],
  },
  {
    id: 'cs4',
    category: 'communication',
    question: 'Your emails and messages tend to be…',
    options: [
      { key: 'a', label: 'Short and to the point', communicationStyle: 'direct' },
      { key: 'b', label: 'Warm and carefully worded', communicationStyle: 'diplomatic' },
      { key: 'c', label: 'Detailed and structured', communicationStyle: 'analytical' },
      { key: 'd', label: 'Full of personality and enthusiasm', communicationStyle: 'expressive' },
    ],
  },
  {
    id: 'cs5',
    category: 'communication',
    question: 'When explaining a decision, you…',
    options: [
      { key: 'a', label: 'State your conclusion first, then the reason if asked', communicationStyle: 'direct' },
      { key: 'b', label: "Walk people through it gently, considering how they'll feel", communicationStyle: 'diplomatic' },
      { key: 'c', label: 'Walk through the logic and evidence step by step', communicationStyle: 'analytical' },
      { key: 'd', label: 'Tell the story of how you got there', communicationStyle: 'expressive' },
    ],
  },

  // --- Core values (5) — 8 distinct value labels shared across all 5
  // questions (see scoring.ts for how the top 3 are tallied).
  {
    id: 'val1',
    category: 'values',
    question: 'What matters most to you in a workplace?',
    options: [
      { key: 'a', label: 'Honesty and doing the right thing', value: 'Integrity' },
      { key: 'b', label: 'Opportunities to learn and grow', value: 'Growth' },
      { key: 'c', label: 'A strong sense of team and community', value: 'Community' },
      { key: 'd', label: 'Being recognized for excellent work', value: 'Excellence' },
    ],
  },
  {
    id: 'val2',
    category: 'values',
    question: "You're most proud of moments when you…",
    options: [
      { key: 'a', label: 'Kept your word even when it was hard', value: 'Integrity' },
      { key: 'b', label: 'Came up with a genuinely new idea', value: 'Innovation' },
      { key: 'c', label: 'Helped your team succeed together', value: 'Collaboration' },
      { key: 'd', label: 'Pushed yourself outside your comfort zone', value: 'Growth' },
    ],
  },
  {
    id: 'val3',
    category: 'values',
    question: 'A healthy work life, to you, means…',
    options: [
      { key: 'a', label: 'Time for family, rest, and life outside work', value: 'Balance' },
      { key: 'b', label: 'Freedom to work your own way', value: 'Independence' },
      { key: 'c', label: 'Being part of a supportive community', value: 'Community' },
      { key: 'd', label: 'Constantly raising your own bar', value: 'Excellence' },
    ],
  },
  {
    id: 'val4',
    category: 'values',
    question: 'When making a tough decision, you weigh…',
    options: [
      { key: 'a', label: "What's the honest, right thing to do", value: 'Integrity' },
      { key: 'b', label: 'What will help the team the most', value: 'Collaboration' },
      { key: 'c', label: "What's the boldest, most creative option", value: 'Innovation' },
      { key: 'd', label: 'What lets you keep control of your own path', value: 'Independence' },
    ],
  },
  {
    id: 'val5',
    category: 'values',
    question: "You'd rather be known for…",
    options: [
      { key: 'a', label: 'Being someone people can always trust', value: 'Integrity' },
      { key: 'b', label: 'Delivering consistently excellent work', value: 'Excellence' },
      { key: 'c', label: 'Bringing people together', value: 'Community' },
      { key: 'd', label: 'Maintaining balance without burning out', value: 'Balance' },
    ],
  },
];

export const QUIZ_QUESTION_IDS = QUIZ_QUESTIONS.map((q) => q.id);
