'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import { ConfirmDelete } from '@/components/network/confirm-delete';
import { PhotoCrop } from '@/components/network/photo-crop';
import { WORK_STATUS, type WorkStatus } from '@/lib/work-status';
import { NETWORK_AREAS, NETWORK_DISTRICTS, NETWORK_EXPERIENCE, NETWORK_HELP, NETWORK_INDUSTRIES, NETWORK_LANGUAGES } from '@/lib/network-options';

type Help = (typeof NETWORK_HELP)[number]['key'];
export type Saved = { displayName: string; jobTitle: string; industry: string; area: string; skills: string; experience: string; about: string; work: string; education: string; languages: string[]; district: string; whatsapp: string; image: string | null; workStatus: string; lookingForWork: boolean; hiring: boolean; visible: boolean; weeklyEmail: boolean; showMemberBadge: boolean } & Record<Help, boolean>;

const BOX = 'mt-1.5 min-h-12 w-full rounded-xl border border-[#cbd5e1] bg-white px-3 font-normal';

/** What makes a profile more useful, and whether each part is filled in. */
const PARTS = ['a photo', 'about you', 'skills', 'work history', 'education', 'languages', 'your Kerala district', 'a WhatsApp number'] as const;
type Filled = { parts: boolean[]; required: boolean };
const filledIn = (s: Saved | null): Filled => ({ parts: [!!s?.image, !!s?.about, !!s?.skills, !!s?.work, !!s?.education, !!s?.languages.length, !!s?.district, !!s?.whatsapp], required: !!s });
const readForm = (f: FormData, hasPhoto: boolean): Filled => {
  const has = (k: string) => String(f.get(k) ?? '').trim() !== '';
  return { parts: [hasPhoto, has('about'), has('skills'), has('work'), has('education'), f.getAll('languages').length > 0, has('district'), has('whatsapp')], required: ['displayName', 'jobTitle', 'industry', 'area', 'experience'].every(has) };
};

const LABELS: Record<string, string> = { displayName: 'Name', jobTitle: 'Job title', industry: 'Industry', area: 'Area', experience: 'Years of experience', skills: 'Skills', about: 'About me', work: 'Work history', education: 'Education', whatsapp: 'WhatsApp number', photo: 'Profile photo', district: 'Kerala district', languages: 'Languages' };

type Start = Partial<Record<'displayName' | 'jobTitle' | 'area' | 'district' | 'whatsapp', string>>;

export function NetworkProfileForm({ saved, accountName, prefill, member }: { saved: Saved | null; accountName: string; prefill?: Start | null; member?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const [round, setRound] = useState(0);
  // Somebody who ticked the old "looking for work" box starts on the matching answer.
  const [work, setWork] = useState(saved?.workStatus || (saved?.lookingForWork ? 'looking' : ''));
  const [filled, setFilled] = useState(() => {
    const start = filledIn(saved);
    if (!saved && prefill) start.parts.splice(6, 2, !!prefill.district, !!prefill.whatsapp);
    return start;
  });
  const save = trpc.network.save.useMutation({
    onSuccess: ({ pending }) => { toast.success(pending ? 'Sent. Our team will check it.' : 'Saved.'); setPhoto(undefined); setRound((n) => n + 1); router.refresh(); },
    onError: (e) => {
      const fields = Object.keys(e.data?.zodError?.fieldErrors ?? {});
      setError(e.data?.zodError ? `Please check: ${fields.map((k) => LABELS[k] ?? k).join(', ') || 'the boxes marked with a star'}.` : e.message);
    },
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
      displayName: s('displayName'), jobTitle: s('jobTitle'), skills: s('skills'), about: s('about'), work: s('work'), education: s('education'), whatsapp: s('whatsapp'),
      languages: f.getAll('languages') as (typeof NETWORK_LANGUAGES)[number][], district: s('district') as (typeof NETWORK_DISTRICTS)[number] | '', photo,
      industry: s('industry') as (typeof NETWORK_INDUSTRIES)[number], area: s('area') as (typeof NETWORK_AREAS)[number], experience: s('experience') as (typeof NETWORK_EXPERIENCE)[number],
      workStatus: work as WorkStatus, showMemberBadge: b('showMemberBadge'), hiring: b('hiring'), visible: b('visible'), weeklyEmail: b('weeklyEmail'),
      ...(Object.fromEntries(NETWORK_HELP.map((h) => [h.key, b(h.key)])) as Record<Help, boolean>),
    });
  };
  const select = (name: 'industry' | 'area' | 'experience', label: string, items: readonly string[]) => (
    <label className="font-semibold">{label} *
      <select name={name} required defaultValue={saved?.[name] ?? (name === 'area' ? prefill?.area : '') ?? ''} className={BOX}>
        <option value="" disabled>Choose</option>
        {items.map((i) => <option key={i}>{i}</option>)}
      </select>
    </label>
  );
  const area = (name: 'about' | 'work' | 'education', label: string, max: number, hint: string) => (
    <label className="font-semibold">{label}<textarea name={name} maxLength={max} rows={3} placeholder={hint} defaultValue={saved?.[name] ?? ''} className={`${BOX} py-3`} /></label>
  );
  const tick = (name: 'hiring' | 'visible' | 'weeklyEmail' | 'showMemberBadge' | Help, label: string) => (
    <label key={name} className="flex min-h-11 items-center gap-3 font-medium">
      <input type="checkbox" name={name} defaultChecked={saved?.[name] === true} className="size-5 shrink-0 accent-[#0f766e]" /> {label}
    </label>
  );
  const done = filled.parts.filter(Boolean).length;
  const percent = Math.round(((done + (filled.required ? 2 : 0)) / (PARTS.length + 2)) * 100);
  const missing = PARTS.filter((_, i) => !filled.parts[i]);
  return (
    <>
    <form onSubmit={submit} onChange={(e) => setFilled(readForm(new FormData(e.currentTarget), filled.parts[0]!))} className="mt-6 flex flex-col gap-4">
      <div className="rounded-xl bg-[#f1f5f9] p-4">
        <p className="font-semibold">Profile strength: {percent}%</p>
        <div className="mt-2 h-2.5 rounded-full bg-[#cbd5e1]"><div className="h-full rounded-full bg-[#0f766e]" style={{ width: `${percent}%` }} /></div>
        {missing.length > 0 && <p className="mt-2 text-sm text-[#475569]">Add {missing.join(', ')}.</p>}
      </div>
      <PhotoCrop key={round} current={saved?.image ?? null} onChange={(data) => { setPhoto(data); setFilled((now) => ({ ...now, parts: [!!data, ...now.parts.slice(1)] })); }} />
      <label className="font-semibold">Name *<input name="displayName" required minLength={2} maxLength={80} defaultValue={saved?.displayName ?? prefill?.displayName ?? accountName} className={BOX} /></label>
      <label className="font-semibold">Your work now (optional)
        <select name="workStatus" value={work} onChange={(e) => setWork(e.target.value)} className={BOX}>
          <option value="">Prefer not to say</option>
          {WORK_STATUS.map((w) => <option key={w.key} value={w.key}>{w.label}</option>)}
        </select>
        {(work === 'looking' || work === 'change') && <span className="text-sm font-normal text-[#475569]">Your profile will show “Open to work”.</span>}
      </label>
      <label className="font-semibold">Job title *<input name="jobTitle" required minLength={2} maxLength={100} defaultValue={saved?.jobTitle ?? prefill?.jobTitle ?? ''} className={BOX} />{work === 'looking' && <span className="text-sm font-normal text-[#475569]">Write the job you are searching for.</span>}</label>
      {select('industry', 'Industry', NETWORK_INDUSTRIES)}
      {select('area', 'Area in Abu Dhabi', NETWORK_AREAS)}
      {select('experience', 'Years of experience', NETWORK_EXPERIENCE)}
      <label className="font-semibold">Skills<input name="skills" maxLength={300} placeholder="Tally, AutoCAD" defaultValue={saved?.skills ?? ''} className={BOX} /></label>
      {area('about', 'About me', 600, 'A few lines about your work and interests')}
      {area('work', 'Work history', 800, 'Accountant, ABC Trading, 2021 to now')}
      {area('education', 'Education', 300, 'B.Com, Calicut University')}
      <fieldset>
        <legend className="font-semibold">Languages</legend>
        <div className="flex flex-wrap gap-x-5">
          {NETWORK_LANGUAGES.map((l) => <label key={l} className="flex min-h-11 items-center gap-2"><input type="checkbox" name="languages" value={l} defaultChecked={saved?.languages.includes(l)} className="size-5 accent-[#0f766e]" /> {l}</label>)}
        </div>
      </fieldset>
      <label className="font-semibold">Kerala district
        <select name="district" defaultValue={saved?.district ?? prefill?.district ?? ''} className={BOX}>
          <option value="">Choose</option>
          {NETWORK_DISTRICTS.map((d) => <option key={d}>{d}</option>)}
        </select>
      </label>
      <label className="font-semibold">WhatsApp number<input name="whatsapp" type="tel" inputMode="tel" maxLength={20} placeholder="+9715xxxxxxxx" defaultValue={saved?.whatsapp ?? prefill?.whatsapp ?? ''} className={BOX} />
        <span className="text-sm font-normal text-[#475569]">Shown only to members you connect with.</span>
      </label>
      {work !== 'looking' && (
        <fieldset>
          <legend className="font-semibold">Do you have a job to offer?</legend>
          {tick('hiring', 'Yes, I am hiring (I can offer a job)')}
        </fieldset>
      )}
      <fieldset>
        <legend className="font-semibold">I can help with</legend>
        {NETWORK_HELP.map((h) => tick(h.key, h.label))}
      </fieldset>
      <div className="rounded-xl border border-[#cbd5e1] p-3">
        {tick('visible', 'Show my profile to other members')}
        {member && tick('showMemberBadge', 'Show a “Registered member” badge (your number stays hidden)')}
        <p className="text-sm text-[#475569]">Approved members see the details above. Your email is not shown. Your WhatsApp number is shown only after a connect request is accepted.</p>
      </div>
      {tick('weeklyEmail', 'Email me once a week about new members in my field and waiting requests')}
      {error && <p role="alert" className="font-semibold text-[#a11d1d]">{error}</p>}
      <button disabled={save.isPending} className="min-h-12 rounded-xl bg-[#0f766e] font-semibold text-white hover:bg-[#115e59] disabled:opacity-60">{saved ? 'Save' : 'Send for approval'}</button>
    </form>
    {/* Outside the form, so that pressing Enter in the confirm box cannot save the profile. */}
    {saved && (
      <div className="mt-10">
        <ConfirmDelete title="Delete my profile" warning="This removes your profile, photo, CV, posts, saved list and connections for good. To stop showing it for a while, untick “Show my profile to other members” and save instead." word="DELETE" button="Delete for good" busy={remove.isPending} onConfirm={() => remove.mutate()} />
      </div>
    )}
    </>
  );
}
