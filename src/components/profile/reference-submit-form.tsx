'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Star, CheckCircle2, AlertCircle } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';

const MIN_LENGTH = 50;
const MAX_LENGTH = 500;

export function ReferenceSubmitForm({ token }: { token: string }) {
  const { data, isLoading, error } = trpc.referee.getRequestByToken.useQuery({ token });
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [text, setText] = useState('');
  const submitReference = trpc.referee.submitReference.useMutation();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-32 rounded-lg" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <AlertCircle className="size-8 text-error" strokeWidth={1.5} />
        <p className="text-foreground">{error?.message ?? 'This reference link is invalid.'}</p>
      </div>
    );
  }

  if (submitReference.isSuccess) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <CheckCircle2 className="size-10 text-success" strokeWidth={1.5} />
        <p className="font-heading text-lg font-semibold text-foreground">Thank you!</p>
        <p className="text-text-secondary">Your reference for {data.memberName} has been submitted.</p>
      </div>
    );
  }

  const canSubmit = rating >= 1 && text.trim().length >= MIN_LENGTH && text.trim().length <= MAX_LENGTH;

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-3">
        {data.memberPhoto && <Image src={data.memberPhoto} alt={data.memberName} width={48} height={48} className="rounded-full object-cover" />}
        <h1 className="font-heading text-xl font-semibold text-foreground">{data.memberName} is requesting a professional reference</h1>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-foreground">Rating</p>
        <div className="flex items-center gap-1" onMouseLeave={() => setHoverRating(0)}>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              aria-label={`${star} star${star === 1 ? '' : 's'}`}
              onMouseEnter={() => setHoverRating(star)}
              onClick={() => setRating(star)}
              className="p-0.5"
            >
              <Star className={`size-7 ${star <= (hoverRating || rating) ? 'fill-gold text-gold' : 'text-border'}`} />
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="reference-text" className="text-sm font-medium text-foreground">
          Your reference
        </label>
        <Textarea
          id="reference-text"
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_LENGTH}
          placeholder="Describe your professional experience working with this person..."
        />
        <p className="text-xs text-text-secondary">
          {text.trim().length}/{MAX_LENGTH} characters (minimum {MIN_LENGTH})
        </p>
      </div>

      {submitReference.isError && (
        <p role="alert" className="text-sm text-error">
          {submitReference.error.message}
        </p>
      )}

      <Button
        type="button"
        disabled={!canSubmit || submitReference.isPending}
        onClick={() => submitReference.mutate({ token, rating, referenceText: text.trim() })}
        className="w-fit bg-gold text-gold-foreground hover:bg-gold/85"
      >
        Submit Reference
      </Button>
    </div>
  );
}
