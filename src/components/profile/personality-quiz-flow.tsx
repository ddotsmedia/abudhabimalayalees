'use client';

import { useId, useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PersonalityResults } from '@/components/profile/personality-results';
import { QUIZ_QUESTIONS } from '@/lib/personality/questions';

type AnswerMap = Record<string, 'a' | 'b' | 'c' | 'd'>;

// Profile Enhancement Phase 2.4 task 5 — "/profile/quiz page with
// step-by-step question flow (1 question per screen, progress bar,
// back/next)." Owns the member's own memberId lookup itself (via
// members.getOwnProfile, same pattern member-social-links-section.tsx
// and every other self-service /profile section already uses) rather
// than requiring the page to pass one in.
export function PersonalityQuizFlow() {
  const { data: ownProfile, isLoading: profileLoading } = trpc.members.getOwnProfile.useQuery();
  const memberId = ownProfile?.id;

  const existing = trpc.profile.getPersonalityProfile.useQuery({ memberId: memberId ?? '' }, { enabled: !!memberId });
  const utils = trpc.useUtils();
  const submitQuiz = trpc.profile.submitQuiz.useMutation({
    onSuccess: () => {
      if (memberId) utils.profile.getPersonalityProfile.invalidate({ memberId });
    },
  });

  const [retaking, setRetaking] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const progressLabelId = useId();

  if (profileLoading || existing.isLoading) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <Skeleton className="h-5 w-40 rounded" />
        <Skeleton className="h-24 rounded-lg" />
      </div>
    );
  }

  if (!memberId) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-sm text-text-secondary shadow-sm sm:p-8">
        Complete your profile first before taking the quiz.
      </div>
    );
  }

  // Already completed, not currently retaking — show the saved result.
  if (existing.data && !retaking && !submitQuiz.data) {
    return (
      <PersonalityResults
        result={existing.data}
        onRetake={() => {
          setRetaking(true);
          setStepIndex(0);
          setAnswers({});
        }}
      />
    );
  }

  // Just submitted this session — show the fresh result.
  if (submitQuiz.data) {
    return <PersonalityResults result={submitQuiz.data} onRetake={() => { setRetaking(true); setStepIndex(0); setAnswers({}); submitQuiz.reset(); }} />;
  }

  const question = QUIZ_QUESTIONS[stepIndex];
  const selected = answers[question.id];
  const isLast = stepIndex === QUIZ_QUESTIONS.length - 1;
  const pct = Math.round(((stepIndex + 1) / QUIZ_QUESTIONS.length) * 100);

  const goNext = () => {
    if (!selected) return;
    if (isLast) {
      const answerList = QUIZ_QUESTIONS.map((q) => ({ questionId: q.id, optionKey: answers[q.id] }));
      submitQuiz.mutate({ answers: answerList as { questionId: string; optionKey: 'a' | 'b' | 'c' | 'd' }[] });
      return;
    }
    setStepIndex((i) => i + 1);
  };

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm">
          <span id={progressLabelId} className="font-medium text-foreground">
            Question {stepIndex + 1} of {QUIZ_QUESTIONS.length}
          </span>
          <span className="text-text-secondary">{pct}%</span>
        </div>
        <div role="progressbar" aria-labelledby={progressLabelId} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-2 w-full overflow-hidden rounded-full bg-border">
          <div className="h-full rounded-full bg-gold transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="font-heading text-lg font-semibold text-foreground">{question.question}</legend>
        <div className="flex flex-col gap-2">
          {question.options.map((option) => {
            const isSelected = selected === option.key;
            return (
              <label
                key={option.key}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors ${
                  isSelected ? 'border-gold bg-gold/10 text-foreground' : 'border-border bg-background text-foreground hover:border-gold/50'
                }`}
              >
                <input
                  type="radio"
                  name={question.id}
                  value={option.key}
                  checked={isSelected}
                  onChange={() => setAnswers((prev) => ({ ...prev, [question.id]: option.key }))}
                  className="size-4 accent-gold"
                />
                {option.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      {submitQuiz.error && (
        <p role="alert" className="text-sm text-error">
          {submitQuiz.error.message}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="outline" disabled={stepIndex === 0} onClick={() => setStepIndex((i) => Math.max(0, i - 1))}>
          Back
        </Button>
        <Button
          type="button"
          disabled={!selected || submitQuiz.isPending}
          onClick={goNext}
          className="bg-gold text-gold-foreground hover:bg-gold/85"
        >
          {submitQuiz.isPending ? 'Calculating…' : isLast ? 'See My Results' : 'Next'}
        </Button>
      </div>
    </div>
  );
}
