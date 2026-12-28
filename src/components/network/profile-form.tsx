'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import { NETWORK_AREAS, NETWORK_EXPERIENCE, NETWORK_HELP, NETWORK_INDUSTRIES } from '@/lib/network-options';

type Saved = { displayName: string; jobTitle: string; industry: string; area: string; skills: string; experience: string; lookingForWork: boolean; hiring: boolean; helpCv: boolean; helpMentoring: boolean; helpCareer: boolean; visible: boolean };

const BOX = 'mt-1.5 min-h-12 w-full rounded-xl border border-[#cbd5e1] bg-white px-3 font-normal';

export function NetworkProfileForm({ saved, accountName }: { saved: Saved | null; accountName: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const save = trpc.network.save.useMutation({
    onSuccess: ({ pending }) => { toast.success(pending ? 'Sent. Our team will check it.' : 'Saved.'); router.refresh(); },
    onError: (e) => setError(e.data?.zodError ? 'Please fill in every box marked with a star.' : e.message),
  });
  const remove = trpc.network.remove.useMutation({ onSuccess: () => { toast.success('Your profile is deleted.'); router.push('/network'); router.refresh(); }, onError: () => setError('Could not delete. Please try again.') });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (save.isPending) return;
    setError('');
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? '');
    const b = (k: string) => f.get(k) === 'on';
    save.mutate({
      displayName: s('displayName'), jobTitle: s('jobTitle'), skills: s('skills'),
      industry: s('industry') as (typeof NETWORK_INDUSTRIES)[number], area: s('area') as (typeof NETWORK_AREAS)[number], experience: s('experience') as (typeof NETWORK_EXPERIENCE)[number],
      lookingForWork: b('lookingForWork'), hiring: b('hiring'), helpCv: b('helpCv'), helpMentoring: b('helpMentoring'), helpCareer: b('helpCareer'), visible: b('visible'),
    });
  };
  const select = (name: 'industry' | 'area' | 'experience', label: string, items: readonly string[]) => (
    <label className="font-semibold">{label} *
      <select name={name} required defaultValue={saved?.[name] ?? ''} className={BOX}>
        <option value="" disabled>Choose</option>
        {items.map((i) => <option key={i}>{i}</option>)}
      </select>
    </label>
  );
  const tick = (name: keyof Saved, label: string) => (
    <label key={name} className="flex min-h-11 items-center gap-3 font-medium">
      <input type="checkbox" name={name} defaultChecked={saved?.[name] === true} className="size-5 shrink-0 accent-[#0f766e]" /> {label}
    </label>
  );
  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
      <label className="font-semibold">Name *<input name="displayName" required minLength={2} maxLength={80} defaultValue={saved?.displayName ?? accountName} className={BOX} /></label>
      <label className="font-semibold">Job title *<input name="jobTitle" required minLength={2} maxLength={100} defaultValue={saved?.jobTitle ?? ''} className={BOX} /></label>
      {select('industry', 'Industry', NETWORK_INDUSTRIES)}
      {select('area', 'Area in Abu Dhabi', NETWORK_AREAS)}
      <label className="font-semibold">Skills<input name="skills" maxLength={300} placeholder="Tally, AutoCAD" defaultValue={saved?.skills ?? ''} className={BOX} /></label>
      {select('experience', 'Years of experience', NETWORK_EXPERIENCE)}
      <fieldset>
        <legend className="sr-only">What you are looking for or offering</legend>
        {tick('lookingForWork', 'I am looking for work')}
        {tick('hiring', 'I am hiring')}
        {NETWORK_HELP.map((h) => tick(h.key, `I can help with ${h.label === 'CV review' ? 'CV review' : h.label.toLowerCase()}`))}
      </fieldset>
      <div className="rounded-xl border border-[#cbd5e1] p-3">
        {tick('visible', 'Show my profile to other members')}
        <p className="text-sm text-[#475569]">Approved members see the details above and your account photo. Your phone and email are not shown.</p>
      </div>
      {error && <p role="alert" className="font-semibold text-[#a11d1d]">{error}</p>}
      <button disabled={save.isPending} className="min-h-12 rounded-xl bg-[#0f766e] font-semibold text-white hover:bg-[#115e59] disabled:opacity-60">{saved ? 'Save' : 'Send for approval'}</button>
      {saved && <button type="button" disabled={remove.isPending} onClick={() => { if (window.confirm('Delete your professional profile?')) remove.mutate(); }} className="min-h-11 font-semibold text-[#a11d1d] underline">Delete my profile</button>}
    </form>
  );
}
