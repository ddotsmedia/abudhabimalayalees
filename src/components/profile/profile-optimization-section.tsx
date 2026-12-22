'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Check, ArrowRight } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import type { ProfileSuggestion, ProfileSuggestionField } from '@/server/db/schema/profile-ai-suggestions';

// Task 4 — non-`bio` suggestions have no suggestedText to auto-fill (see
// AUTO_FILLABLE_FIELDS in src/lib/ai/profile-optimizer.ts), so each links
// to wherever that field actually lives instead of a button that would
// silently write to a page the member isn't looking at.
const FIELD_LINKS: Record<Exclude<ProfileSuggestionField, 'bio'>, string> = {
  professionalSummary: '/complete-profile',
  interestsAreas: '/complete-profile',
  skills: '/complete-profile',
  photo: '/profile#photo',
  socialLinks: '/profile#social-links',
};

function SuggestionCard({ suggestion }: { suggestion: ProfileSuggestion }) {
  const utils = trpc.useUtils();
  const [editedText, setEditedText] = useState(suggestion.suggestedText ?? '');
  const apply = trpc.profile.applySuggestion.useMutation({
    onSuccess: () => {
      utils.profile.getProfileOptimizationSuggestions.invalidate();
      utils.members.getOwnProfile.invalidate();
    },
  });

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-background p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-foreground">{suggestion.title}</p>
        {suggestion.applied && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
            <Check className="size-3" /> Applied
          </span>
        )}
      </div>
      <p className="text-sm text-text-secondary">{suggestion.message}</p>

      {suggestion.suggestedText && !suggestion.applied && (
        <div className="mt-1 flex flex-col gap-2">
          <Textarea value={editedText} onChange={(e) => setEditedText(e.target.value)} rows={3} className="bg-card text-sm" />
          <Button
            type="button"
            size="sm"
            className="self-start bg-gold text-gold-foreground hover:bg-gold/85"
            disabled={apply.isPending || !editedText.trim()}
            onClick={() => apply.mutate({ suggestionId: suggestion.id, field: 'bio', text: editedText.trim() })}
          >
            {apply.isPending ? 'Applying…' : 'Apply Suggestion'}
          </Button>
        </div>
      )}

      {!suggestion.suggestedText && suggestion.field !== 'bio' && !suggestion.applied && (
        <Button variant="outline" size="sm" className="self-start" render={<Link href={FIELD_LINKS[suggestion.field]} />}>
          Go update this
          <ArrowRight className="size-3.5" />
        </Button>
      )}
    </div>
  );
}

// Profile Enhancement Phase 1.1 task 4 — placed on /profile, not
// "/dashboard/profile" as the brief literally says: no such route exists
// (the dashboard's "My Profile" tab is just a link out to /profile,
// same as every other member self-service field), and Apply Suggestion
// needs to sit next to the fields it can actually affect. Same
// reconciliation category as Registration Phase 7.1's completion widget
// placement. See BLOCKERS.md.
export function ProfileOptimizationSection() {
  const { data, isLoading } = trpc.profile.getProfileOptimizationSuggestions.useQuery();

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2">
        <Sparkles className="size-5 text-gold" />
        <h2 className="font-heading text-lg font-semibold text-foreground">Profile Optimization Tips</h2>
      </div>

      {isLoading && <Skeleton className="h-24 rounded-lg" />}

      {/* A brand-new member with no `members` row yet — nothing to
          analyze until the form below is saved once. */}
      {data && !data.hasProfile && (
        <p className="text-sm text-text-secondary">Save your profile below to get personalized tips.</p>
      )}

      {data?.hasProfile && !data.configured && (
        <p className="text-sm text-text-secondary">
          AI-powered profile suggestions aren&apos;t available yet — this feature needs an Anthropic API key that hasn&apos;t been
          configured.
        </p>
      )}

      {data?.hasProfile && data.configured && data.suggestions.length === 0 && (
        <p className="text-sm text-text-secondary">No suggestions right now — check back after your next profile update.</p>
      )}

      {data?.hasProfile && data.configured && data.suggestions.length > 0 && (
        <div className="flex flex-col gap-3">
          {data.suggestions.map((s) => (
            <SuggestionCard key={s.id} suggestion={s} />
          ))}
        </div>
      )}

      {data?.generatedAt && (
        <p className="text-xs text-text-secondary">Last updated {new Date(data.generatedAt).toLocaleDateString('en-GB')}</p>
      )}
    </div>
  );
}
