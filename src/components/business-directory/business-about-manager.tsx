'use client';

import { useState, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { BookText, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';

type MyBusiness = {
  id: string;
  name: string;
  companyDescription: string | null;
  companyMission: string | null;
  companyVision: string | null;
  companyValues: string[];
  aboutHistory: string | null;
};

const MAX_VALUES = 20;

// Business Directory Phase 11.1 task 2 -- the owner-facing form behind
// `businesses.updateAbout`, same "list every owned business, one card
// per business" pattern as `BusinessSocialLinksManager` on this same
// /business-settings hub page. `getMyBusinesses`'s own full-row select
// already carries the new columns (no separate `getAbout` fetch
// needed here -- see that procedure's own comment in businesses.ts).
function AboutForm({ business }: { business: MyBusiness }) {
  const utils = trpc.useUtils();
  const [companyDescription, setCompanyDescription] = useState(business.companyDescription ?? '');
  const [companyMission, setCompanyMission] = useState(business.companyMission ?? '');
  const [companyVision, setCompanyVision] = useState(business.companyVision ?? '');
  const [companyValues, setCompanyValues] = useState<string[]>(business.companyValues);
  const [valueInput, setValueInput] = useState('');
  const [aboutHistory, setAboutHistory] = useState(business.aboutHistory ?? '');

  const updateAbout = trpc.businesses.updateAbout.useMutation({
    onSuccess: () => utils.businesses.getMyBusinesses.invalidate(),
  });

  function addValue() {
    const trimmed = valueInput.trim();
    if (!trimmed || companyValues.length >= MAX_VALUES || companyValues.includes(trimmed)) return;
    setCompanyValues((prev) => [...prev, trimmed]);
    setValueInput('');
  }

  function onValueKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addValue();
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    updateAbout.mutate({
      businessId: business.id,
      companyDescription: companyDescription.trim() || undefined,
      companyMission: companyMission.trim() || undefined,
      companyVision: companyVision.trim() || undefined,
      companyValues,
      aboutHistory: aboutHistory.trim() || undefined,
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`desc-${business.id}`}>Company description</Label>
        <p className="text-xs text-text-secondary">Aim for around 500-1000 characters. Supports Markdown (**bold**, *italic*, [links](url)).</p>
        <Textarea
          id={`desc-${business.id}`}
          value={companyDescription}
          onChange={(e) => setCompanyDescription(e.target.value)}
          rows={6}
          maxLength={2000}
          placeholder="Tell customers what your business does, what makes it different, and who it serves..."
        />
        <p className="text-right text-xs text-text-secondary">{companyDescription.length}/2000</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`mission-${business.id}`}>Mission</Label>
          <Textarea id={`mission-${business.id}`} value={companyMission} onChange={(e) => setCompanyMission(e.target.value)} rows={3} maxLength={500} placeholder="Why does your business exist?" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`vision-${business.id}`}>Vision</Label>
          <Textarea id={`vision-${business.id}`} value={companyVision} onChange={(e) => setCompanyVision(e.target.value)} rows={3} maxLength={500} placeholder="Where is your business headed?" />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`value-${business.id}`}>Company values</Label>
        <div className="flex gap-2">
          <Input
            id={`value-${business.id}`}
            value={valueInput}
            onChange={(e) => setValueInput(e.target.value)}
            onKeyDown={onValueKeyDown}
            maxLength={60}
            placeholder="e.g. Integrity"
          />
          <Button type="button" variant="outline" onClick={addValue} disabled={!valueInput.trim() || companyValues.length >= MAX_VALUES}>
            Add
          </Button>
        </div>
        {companyValues.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {companyValues.map((value) => (
              <span key={value} className="inline-flex items-center gap-1 rounded-full bg-gold/10 px-2.5 py-1 text-xs font-medium text-gold">
                {value}
                <button
                  type="button"
                  aria-label={`Remove ${value}`}
                  onClick={() => setCompanyValues((prev) => prev.filter((v) => v !== value))}
                  className="rounded-full hover:bg-gold/20"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`history-${business.id}`}>Our story / founding history</Label>
        <Textarea
          id={`history-${business.id}`}
          value={aboutHistory}
          onChange={(e) => setAboutHistory(e.target.value)}
          rows={6}
          maxLength={4000}
          placeholder="How did your business get started? Supports Markdown too."
        />
      </div>

      {updateAbout.error && <p className="text-sm text-error">{updateAbout.error.message}</p>}
      {updateAbout.isSuccess && <p className="text-sm text-success">Saved.</p>}
      <Button type="submit" disabled={updateAbout.isPending} className="self-start bg-gold text-gold-foreground hover:bg-gold/85">
        {updateAbout.isPending ? 'Saving...' : 'Save About section'}
      </Button>
    </form>
  );
}

export function BusinessAboutManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  const businesses = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <BookText className="size-8 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You don&apos;t have any registered businesses yet.</p>
        <Button render={<Link href="/business-register" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Register a business
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {businesses.map((business) => (
        <AboutForm key={business.id} business={business} />
      ))}
    </div>
  );
}
