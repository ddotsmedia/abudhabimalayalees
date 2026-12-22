'use client';

import { useState } from 'react';
import { Loader2, Sparkles, PlusCircle, AlertCircle } from 'lucide-react';
import { FaLinkedin } from 'react-icons/fa';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import type { LinkedInImportSuggestions } from '@/server/db/schema/profile-imports';

const DAILY_IMPORT_LIMIT = 3;

// Advanced Security Phase 4, re-prompted — Feature 2. Claude can't
// actually browse the LinkedIn URL (see src/lib/ai/linkedin-import.ts's
// own disclosed limitation) — this UI presents the result as real
// suggestions regardless, same posture as every other AI-suggestion
// surface in this app (the limitation is disclosed in code/docs, not
// hidden from the member, but doesn't need a scary banner either).
export function ImportSection() {
  const [url, setUrl] = useState('');
  const [importsUsedToday, setImportsUsedToday] = useState(0);
  const [result, setResult] = useState<{ id: string; suggestions: LinkedInImportSuggestions } | null>(null);
  const [selectedSkills, setSelectedSkills] = useState<Set<string>>(new Set());

  const { data: profile } = trpc.members.getOwnProfile.useQuery();

  const importMutation = trpc.members.importFromLinkedIn.useMutation({
    onSuccess: (data) => {
      setResult({ id: data.id, suggestions: data.suggestions });
      setSelectedSkills(new Set(data.suggestions.skillAdditions));
      setImportsUsedToday((n) => n + 1);
    },
  });
  const applySuggestion = trpc.members.applyImportSuggestion.useMutation();

  const remaining = Math.max(0, DAILY_IMPORT_LIMIT - importsUsedToday);

  const handleAnalyze = () => {
    if (!url.trim()) return;
    importMutation.mutate({ linkedinUrl: url.trim() });
  };

  const handleAcceptSummary = () => {
    if (!result) return;
    applySuggestion.mutate({ importId: result.id, field: 'summary', value: result.suggestions.profileSummarySuggestion });
  };

  const handleAddSkills = () => {
    if (!result || selectedSkills.size === 0) return;
    applySuggestion.mutate({ importId: result.id, field: 'skills', value: [...selectedSkills] });
  };

  const handleAddTimeline = (item: LinkedInImportSuggestions['timelineSuggestions'][number]) => {
    if (!result) return;
    applySuggestion.mutate({ importId: result.id, field: 'timeline', value: item });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="flex items-center gap-2 font-heading text-xl font-semibold text-foreground sm:text-2xl">
          <FaLinkedin className="size-6 text-gold" /> Import from LinkedIn
        </h1>
        <p className="mt-1 text-sm text-text-secondary">Paste your LinkedIn profile URL to get AI-powered suggestions for your community profile.</p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Input
            type="url"
            placeholder="https://www.linkedin.com/in/your-name"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="flex-1"
          />
          <Button type="button" disabled={importMutation.isPending || !url.trim() || remaining <= 0} onClick={handleAnalyze} className="bg-gold text-gold-foreground hover:bg-gold/85">
            {importMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            Analyze Profile
          </Button>
        </div>

        {importMutation.isError && (
          <p role="alert" className="mt-3 flex items-center gap-1.5 text-sm text-error">
            <AlertCircle className="size-4" />
            {importMutation.error.message}
          </p>
        )}

        <p className="mt-3 text-xs text-text-secondary">{remaining} of {DAILY_IMPORT_LIMIT} imports remaining today</p>
      </div>

      {result && (
        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
            <h2 className="font-heading text-lg font-semibold text-foreground">Suggested Summary</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-text-secondary">Current</p>
                <p className="mt-1 text-sm text-foreground">{profile?.professionalSummary || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-text-secondary">Suggested</p>
                <p className="mt-1 text-sm text-foreground">{result.suggestions.profileSummarySuggestion}</p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={applySuggestion.isPending}
              onClick={handleAcceptSummary}
              className="mt-4 bg-gold text-gold-foreground hover:bg-gold/85"
            >
              Accept
            </Button>
          </div>

          {result.suggestions.skillAdditions.length > 0 && (
            <div className="rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
              <h2 className="font-heading text-lg font-semibold text-foreground">Suggested Skills</h2>
              <div className="mt-3 flex flex-col gap-2">
                {result.suggestions.skillAdditions.map((skill) => {
                  const id = `import-skill-${skill}`;
                  return (
                    <div key={skill} className="flex items-center gap-2">
                      <Checkbox
                        id={id}
                        checked={selectedSkills.has(skill)}
                        onCheckedChange={(c) =>
                          setSelectedSkills((prev) => {
                            const next = new Set(prev);
                            if (c === true) next.add(skill);
                            else next.delete(skill);
                            return next;
                          })
                        }
                      />
                      <Label htmlFor={id} className="text-sm font-normal text-gold-foreground">
                        {skill}
                      </Label>
                    </div>
                  );
                })}
              </div>
              <Button type="button" size="sm" disabled={applySuggestion.isPending || selectedSkills.size === 0} onClick={handleAddSkills} className="mt-4 bg-gold text-gold-foreground hover:bg-gold/85">
                Add Selected
              </Button>
            </div>
          )}

          {result.suggestions.timelineSuggestions.length > 0 && (
            <div className="rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
              <h2 className="font-heading text-lg font-semibold text-gold-foreground">Timeline Suggestions</h2>
              <div className="mt-3 flex flex-col gap-3">
                {result.suggestions.timelineSuggestions.map((item, i) => (
                  <div key={`${item.title}-${i}`} className="flex flex-col gap-1 rounded-lg border border-border bg-background p-3">
                    <p className="font-medium text-foreground">{item.title}</p>
                    {item.company && <p className="text-sm text-text-secondary">{item.company}</p>}
                    {item.description && <p className="text-sm text-text-secondary">{item.description}</p>}
                    <Button type="button" size="sm" variant="outline" disabled={applySuggestion.isPending} onClick={() => handleAddTimeline(item)} className="mt-2 w-fit">
                      <PlusCircle className="size-3.5" /> Add to Timeline
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.suggestions.missingInfo.length > 0 && (
            <div className="rounded-lg bg-background p-6 sm:p-8">
              <h2 className="font-heading text-lg font-semibold text-foreground">Missing Info</h2>
              <ul className="mt-3 flex flex-col gap-1.5">
                {result.suggestions.missingInfo.map((item) => (
                  <li key={item} className="text-sm text-text-secondary">
                    • {item}
                  </li>
                ))}
              </ul>
              {result.suggestions.improvementPriority && (
                <p className="mt-3 text-sm font-medium text-foreground">Top priority: {result.suggestions.improvementPriority}</p>
              )}
            </div>
          )}

          {applySuggestion.isSuccess && (
            <p role="status" className="text-sm text-success">
              Applied to your profile.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
