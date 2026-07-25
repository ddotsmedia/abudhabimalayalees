import { WORK_STYLE_VALUES, COMMUNICATION_STYLE_VALUES } from '@/server/db/schema/enums';
import { QUIZ_QUESTIONS, type WorkStyle, type CommunicationStyle } from './questions';

export type QuizAnswerInput = { questionId: string; optionKey: string };

export type QuizResult = {
  workStyle: WorkStyle;
  communicationStyle: CommunicationStyle;
  values: string[];
  strengths: string[];
};

// Profile Enhancement Phase 2.4 task 4 — server-authoritative scoring
// (never trust a client-computed result — same "recompute, don't trust
// the caller" posture as profile-completeness.ts's own score). Iterates
// QUIZ_QUESTIONS in its own fixed canonical order (not the order answers
// arrived in the request) so tie-break ordering below is deterministic
// regardless of what order the client submitted answers in.
export function scoreQuiz(answers: QuizAnswerInput[]): QuizResult {
  const byQuestionId = new Map(answers.map((a) => [a.questionId, a.optionKey]));

  const workStyleCounts = new Map<WorkStyle, number>();
  const communicationCounts = new Map<CommunicationStyle, number>();
  // Map insertion order = first-seen order while walking QUIZ_QUESTIONS
  // in canonical order — used as the tie-break for "top 3" below (JS
  // Maps preserve insertion order).
  const valueCounts = new Map<string, number>();
  const strengthCounts = new Map<string, number>();

  for (const question of QUIZ_QUESTIONS) {
    const optionKey = byQuestionId.get(question.id);
    const option = question.options.find((o) => o.key === optionKey);
    if (!option) continue; // validated by the caller before scoring; defensive only

    if (question.category === 'work_preference' && option.workStyle) {
      workStyleCounts.set(option.workStyle, (workStyleCounts.get(option.workStyle) ?? 0) + 1);
      for (const strength of option.strengths ?? []) {
        strengthCounts.set(strength, (strengthCounts.get(strength) ?? 0) + 1);
      }
    }
    if (question.category === 'communication' && option.communicationStyle) {
      communicationCounts.set(option.communicationStyle, (communicationCounts.get(option.communicationStyle) ?? 0) + 1);
    }
    if (question.category === 'values' && option.value) {
      valueCounts.set(option.value, (valueCounts.get(option.value) ?? 0) + 1);
    }
  }

  // Dominant dimension = highest count; ties broken by the enum's own
  // declared order (WORK_STYLE_VALUES/COMMUNICATION_STYLE_VALUES) so the
  // result never depends on Map iteration order or answer submission
  // order.
  const workStyle = WORK_STYLE_VALUES.reduce((best, style) => ((workStyleCounts.get(style) ?? 0) > (workStyleCounts.get(best) ?? 0) ? style : best));
  const communicationStyle = COMMUNICATION_STYLE_VALUES.reduce((best, style) =>
    (communicationCounts.get(style) ?? 0) > (communicationCounts.get(best) ?? 0) ? style : best,
  );

  const topN = (counts: Map<string, number>, n: number): string[] =>
    [...counts.entries()]
      .sort((a, b) => b[1] - a[1]) // count desc; equal counts keep Map insertion (first-seen) order — Array.sort is stable in Node/V8
      .slice(0, n)
      .map(([key]) => key);

  return {
    workStyle,
    communicationStyle,
    values: topN(valueCounts, 3),
    strengths: topN(strengthCounts, 3),
  };
}

// Profile Enhancement Phase 2.4 task 3 — the tRPC layer's own
// server-side validation before scoring: every one of the 15 canonical
// question ids must be answered exactly once, and each answer's
// optionKey must be a real option on that question. Returns a list of
// problems (empty = valid) rather than throwing directly, so the router
// controls the exact TRPCError shape.
export function validateQuizAnswers(answers: QuizAnswerInput[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();

  for (const answer of answers) {
    if (seen.has(answer.questionId)) problems.push(`Duplicate answer for question "${answer.questionId}".`);
    seen.add(answer.questionId);
  }

  for (const question of QUIZ_QUESTIONS) {
    const optionKey = answers.find((a) => a.questionId === question.id)?.optionKey;
    if (!optionKey) {
      problems.push(`Missing answer for question "${question.id}".`);
      continue;
    }
    if (!question.options.some((o) => o.key === optionKey)) {
      problems.push(`Invalid option "${optionKey}" for question "${question.id}".`);
    }
  }

  const knownIds = new Set(QUIZ_QUESTIONS.map((q) => q.id));
  for (const answer of answers) {
    if (!knownIds.has(answer.questionId)) problems.push(`Unknown question "${answer.questionId}".`);
  }

  return problems;
}
