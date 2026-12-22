'use client';

import { useState } from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import type { CareerLevel } from '@/lib/career-level';

// Profile Enhancement Phase 1.2 task 4 — mirrors Phase 1.1's own choice
// (profile-optimization-section.tsx) to hardcode English strings rather
// than wiring into src/lib/i18n: that phase's UI is new, shares this
// page, and the existing i18n coverage is scoped to "core registration
// strings" that predate either AI feature. See BLOCKERS.md.
//
// Generates a *preview* only — nothing is saved until the member accepts
// it (copying it into the professionalSummary field below, still
// editable) and hits the form's own "Save & continue". A failed
// generation resets to this same blank/"Generate Summary" state (task
// 5's fallback), it doesn't get stuck on a spinner or a stale preview.
export function AiSummaryGenerator({
  careerLevel,
  onGenerated,
}: {
  careerLevel: CareerLevel | '';
  onGenerated: (summary: string) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const generate = trpc.profile.generateProfileSummary.useMutation({
    onSuccess: (data) => setPreview(data.summary),
  });

  const onGenerateClick = () => {
    setPreview(null);
    generate.mutate(careerLevel ? { careerLevel } : {});
  };

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed border-gold/50 bg-gold/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          <Sparkles className="size-4 text-gold" />
          AI Summary
        </p>
        <Button type="button" variant="outline" size="sm" disabled={generate.isPending} onClick={onGenerateClick}>
          {generate.isPending ? (
            'Generating…'
          ) : preview ? (
            <>
              <RefreshCw className="size-3.5" /> Regenerate
            </>
          ) : (
            'Generate Summary'
          )}
        </Button>
      </div>

      {generate.isError && (
        <p role="alert" className="text-sm text-error">
          {generate.error instanceof Error ? generate.error.message : 'Could not generate a summary right now.'}
        </p>
      )}

      {preview ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-text-secondary">{preview}</p>
          <Button
            type="button"
            size="sm"
            className="self-start bg-gold text-gold-foreground hover:bg-gold/85"
            onClick={() => {
              onGenerated(preview);
              setPreview(null);
            }}
          >
            Use this summary
          </Button>
        </div>
      ) : (
        !generate.isPending && (
          <p className="text-xs text-text-secondary">
            Let AI draft a summary from your career level and skills — you can edit it before saving.
          </p>
        )
      )}
    </div>
  );
}
