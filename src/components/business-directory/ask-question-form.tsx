'use client';

import { useState, type FormEvent } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

// SEO Phase 7.2 — same "local draft state, one mutation on submit, no
// invalidation of the public list since a fresh question is unanswered
// and therefore invisible on the public getQA-backed page anyway"
// pattern as SubmitReviewForm (business-reviews-section.tsx) — a new
// question doesn't need a `utils.businesses.getQA.invalidate()` call the
// way a new review does, because getQA never returns it until an owner
// answers.
export function AskQuestionForm({ businessId }: { businessId: string }) {
  const [question, setQuestion] = useState('');
  const askQuestion = trpc.businesses.askQuestion.useMutation({
    onSuccess: () => setQuestion(''),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (question.trim().length < 5) return;
    askQuestion.mutate({ businessId, question: question.trim() });
  };

  if (askQuestion.isSuccess) {
    return (
      <p className="rounded-lg border border-border bg-background p-3 text-sm text-text-secondary">
        Thanks — your question was sent to the business. It&apos;ll appear here once answered.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <p className="text-sm font-medium text-foreground">Ask a question</p>
      <Textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value.slice(0, 500))}
        placeholder="What would you like to know about this business?"
        rows={3}
      />
      {askQuestion.error && <p className="text-sm text-error">{askQuestion.error.message}</p>}
      <Button
        type="submit"
        size="sm"
        disabled={question.trim().length < 5 || askQuestion.isPending}
        className="w-fit bg-gold text-gold-foreground hover:bg-gold/85"
      >
        {askQuestion.isPending ? 'Sending...' : 'Send question'}
      </Button>
    </form>
  );
}
