'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import type { StepProps } from './types';

type TimelineType = 'job' | 'education' | 'certification';

const SECTIONS: { type: TimelineType; title: string; titleLabel: string; companyLabel: string }[] = [
  { type: 'job', title: 'Experience', titleLabel: 'Job title', companyLabel: 'Company' },
  { type: 'education', title: 'Education', titleLabel: 'Degree / Qualification', companyLabel: 'School / University' },
  { type: 'certification', title: 'Certifications', titleLabel: 'Certification name', companyLabel: 'Issuing organization' },
];

function TimelineForm({ type, titleLabel, companyLabel, onAdded }: { type: TimelineType; titleLabel: string; companyLabel: string; onAdded: () => void }) {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isCurrent, setIsCurrent] = useState(false);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const addEntry = trpc.profile.addTimelineEntry.useMutation({
    onSuccess: () => {
      setTitle('');
      setCompany('');
      setLocation('');
      setStartDate('');
      setEndDate('');
      setIsCurrent(false);
      setDescription('');
      onAdded();
    },
    onError: (err) => setError(err.message),
  });

  async function onSubmit() {
    setError(null);
    if (!title.trim() || !startDate) {
      setError('Add a title and start date.');
      return;
    }
    await addEntry.mutateAsync({
      type,
      title: title.trim(),
      company: company.trim() || undefined,
      location: location.trim() || undefined,
      startDate,
      endDate: isCurrent ? undefined : endDate || undefined,
      isCurrent,
      description: description.trim() || undefined,
    });
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Input placeholder={titleLabel} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Input placeholder={companyLabel} value={company} onChange={(e) => setCompany(e.target.value)} />
      </div>
      <Input placeholder="Location (optional)" value={location} onChange={(e) => setLocation(e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-text-secondary">Start date</Label>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-text-secondary">End date</Label>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} disabled={isCurrent} />
        </div>
      </div>
      <Label className="flex items-center gap-2 text-sm text-text-secondary">
        <Checkbox checked={isCurrent} onCheckedChange={(checked) => setIsCurrent(checked === true)} />
        {type === 'job' ? 'Currently working here' : 'Currently studying here'}
      </Label>
      <Textarea placeholder="Description (optional)" rows={2} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
      {error && <p className="text-xs text-error">{error}</p>}
      <Button type="button" size="sm" variant="outline" onClick={onSubmit} disabled={addEntry.isPending} className="gap-1 self-start">
        <Plus className="size-3.5" />
        {addEntry.isPending ? 'Adding...' : 'Add'}
      </Button>
    </div>
  );
}

// Advanced Professional Registration Form — Step 5. Reuses the existing
// unified `career_timeline` table/router (`profile.addTimelineEntry`/
// `deleteTimelineEntry`/`getTimeline`) for all three sub-sections
// (Experience/Education/Certifications) — no new member_experience/
// member_education/member_certifications tables. Drag-to-reorder and a
// separate certificate-file upload were scope-trimmed: `career_timeline`
// has no `order_index`/`cert_url` columns (it's sorted by `startDate`
// descending, same as every other reader of this table), and adding
// either would touch every existing consumer of this table for a
// feature this task doesn't strictly need to function. See BLOCKERS.md.
export function ExperienceEducationStep({ onNext, onBack }: StepProps) {
  const utils = trpc.useUtils();
  const profile = trpc.members.getOwnProfile.useQuery();
  const memberId = profile.data?.id;
  const timeline = trpc.profile.getTimeline.useQuery({ memberId: memberId! }, { enabled: !!memberId });
  const deleteEntry = trpc.profile.deleteTimelineEntry.useMutation({
    onSuccess: () => utils.profile.getTimeline.invalidate({ memberId }),
  });
  const updateProfile = trpc.members.updateCompleteProfile.useMutation();

  async function onContinue() {
    await updateProfile.mutateAsync({ registrationStep: 5 });
    onNext();
  }

  return (
    <div className="flex flex-col gap-6">
      {SECTIONS.map((section) => {
        const entries = (timeline.data ?? []).filter((e) => e.type === section.type);
        return (
          <div key={section.type} className="flex flex-col gap-2">
            <h3 className="font-heading text-sm font-semibold text-foreground">{section.title}</h3>
            {entries.map((entry) => (
              <div key={entry.id} className="flex items-start justify-between gap-2 rounded-lg border border-border bg-card p-3 text-sm">
                <div>
                  <p className="font-medium text-foreground">{entry.title}</p>
                  {entry.company && <p className="text-text-secondary">{entry.company}</p>}
                  <p className="text-xs text-text-secondary">
                    {entry.startDate} — {entry.isCurrent ? 'Present' : entry.endDate}
                  </p>
                </div>
                <button type="button" onClick={() => deleteEntry.mutate({ id: entry.id })} aria-label={`Remove ${entry.title}`} className="text-text-secondary hover:text-error">
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
            <TimelineForm type={section.type} titleLabel={section.titleLabel} companyLabel={section.companyLabel} onAdded={() => utils.profile.getTimeline.invalidate({ memberId })} />
          </div>
        );
      })}

      <div className="flex items-center justify-between gap-3">
        {onBack && (
          <Button type="button" variant="outline" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="button" onClick={onContinue} className="ml-auto bg-gold text-gold-foreground hover:bg-gold/85">
          Continue
        </Button>
      </div>
    </div>
  );
}
