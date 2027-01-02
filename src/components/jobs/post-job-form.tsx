'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { RichTextEditor } from '@/components/editor/rich-text-editor';
import { htmlToPlainText } from '@/lib/sanitize-html';
import { normalizeUaeMobile } from '@/lib/uae-phone';
import { advertTips, scamWarnings, writeDescription, JOB_BENEFITS, JOB_TEMPLATES, parseJobMessage } from '@/lib/job-helpers';
import { NETWORK_AREAS, NETWORK_INDUSTRIES } from '@/lib/network-options';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { JOB_TYPE_LABELS, JOB_TYPE_VALUES, JOB_REMOTE_LABELS } from '@/components/jobs/job-card';

const REMOTE_VALUES = ['onsite', 'hybrid', 'remote'] as const;
const EXPERIENCE_VALUES = ['entry', 'mid', 'senior', 'executive', 'any'] as const;
const EXPERIENCE_LABELS: Record<string, string> = {
  entry: 'Entry level',
  mid: 'Mid level',
  senior: 'Senior level',
  executive: 'Executive',
  any: 'Any level',
};
const APPLY_METHOD_LABELS: Record<string, string> = {
  phone: 'WhatsApp or call',
  internal: 'Through this site',
  email: 'Email',
  external_url: 'External URL',
};

const DRAFT_KEY = 'adm-job-draft';
const CHIP = 'min-h-11 rounded-full border border-input px-4 text-sm font-medium hover:bg-muted';
const SELECT = 'min-h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm';

/** An older job saved as plain text, made safe for the editor. */
const writePlain = (text: string) => `<p>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')}</p>`;

export function PostJobForm({ isAdmin = false }: { isAdmin?: boolean }) {
  const router = useRouter();
  const createJob = trpc.jobs.create.useMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [area, setArea] = useState('Abu Dhabi');
  const [employmentType, setEmploymentType] = useState<(typeof JOB_TYPE_VALUES)[number]>('full_time');
  const [remoteType, setRemoteType] = useState<(typeof REMOTE_VALUES)[number]>('onsite');
  const [industry, setIndustry] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<(typeof EXPERIENCE_VALUES)[number]>('any');
  const [skillsInput, setSkillsInput] = useState('');
  // PWA & Rich Text Phase 3 — same pattern as business-register-form.tsx:
  // `description` is now derived plain text from the editor's HTML.
  const [descriptionHtml, setDescriptionHtml] = useState('');
  const description = htmlToPlainText(descriptionHtml);
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [salaryVisible, setSalaryVisible] = useState(false);
  const [applyMethod, setApplyMethod] = useState<'phone' | 'internal' | 'email' | 'external_url'>('phone');
  const [applyPhone, setApplyPhone] = useState('');
  const [preview, setPreview] = useState(false);
  const [applyEmail, setApplyEmail] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const readMessage = trpc.jobs.readMessage.useMutation();
  const [benefits, setBenefits] = useState<string[]>([]);
  const [hours, setHours] = useState('');
  const [before, setBefore] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const oldJobs = trpc.jobs.myListings.useQuery(undefined, { retry: false }).data ?? [];

  // The draft stays on this device only.
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser storage is only readable after mounting
      setDraft(localStorage.getItem(DRAFT_KEY));
    } catch {}
  }, []);

  const values = { title, company, area, employmentType, remoteType, industry, experienceLevel, skillsInput, descriptionHtml, salaryMin, salaryMax, salaryVisible, applyMethod, applyPhone, applyEmail, applyUrl, hours, benefits };

  /** Puts saved or pasted values into the form. Only the values given are changed. */
  const fill = (v: Partial<typeof values>) => {
    const set = <T,>(value: T | undefined, setter: (x: T) => void) => { if (value !== undefined) setter(value); };
    set(v.title, setTitle); set(v.company, setCompany); set(v.area, setArea); set(v.employmentType, setEmploymentType);
    set(v.remoteType, setRemoteType); set(v.industry, setIndustry); set(v.experienceLevel, setExperienceLevel);
    set(v.skillsInput, setSkillsInput); set(v.descriptionHtml, setDescriptionHtml); set(v.salaryMin, setSalaryMin);
    set(v.salaryMax, setSalaryMax); set(v.salaryVisible, setSalaryVisible); set(v.applyMethod, setApplyMethod);
    set(v.applyPhone, setApplyPhone); set(v.applyEmail, setApplyEmail); set(v.applyUrl, setApplyUrl);
    set(v.hours, setHours); set(v.benefits, setBenefits);
    setPreview(false);
    setFormError(null);
  };

  const fromMessage = async () => {
    if (!message.trim()) return setNote('Paste the job message first.');
    const j = parseJobMessage(message);
    fill({
      title: j.title || undefined, company: j.company || undefined, area: j.area || undefined,
      employmentType: j.employmentType, descriptionHtml: j.descriptionHtml || undefined,
      salaryMin: j.salaryMin || undefined, salaryMax: j.salaryMax || undefined, salaryVisible: j.salaryMin ? true : undefined,
      applyMethod: j.phone ? 'phone' : j.email ? 'email' : undefined, applyPhone: j.phone || undefined, applyEmail: j.email || undefined,
      benefits: j.benefits,
    });
    setNote('Reading your message…');
    // The rules above fill the form at once; AI then improves it when it is switched on.
    const ai = await readMessage.mutateAsync({ message }).then((r) => r.job).catch(() => null);
    if (ai) {
      fill({
        title: ai.title || undefined, company: ai.company || undefined, area: ai.area || undefined, industry: ai.industry || undefined,
        employmentType: ai.employmentType, remoteType: ai.remoteType, experienceLevel: ai.experienceLevel,
        skillsInput: ai.skills.join(', ') || undefined, descriptionHtml: ai.descriptionHtml || undefined, hours: ai.hours || undefined,
        salaryMin: ai.salaryMin || undefined, salaryMax: ai.salaryMax || undefined, salaryVisible: ai.salaryMin ? true : undefined,
        benefits: ai.benefits,
      });
    }
    setNote(ai ? 'Filled with AI. Please check every field before sending.' : 'Form filled. Please check every field before sending.');
  };

  const fromTemplate = (label: string) => {
    const j = JOB_TEMPLATES.find((x) => x.label === label)!;
    const descriptionHtml = writeDescription({ title: j.title, company, area, hours, benefits, skills: j.skills });
    fill({ title: j.title, industry: j.industry, skillsInput: j.skills, descriptionHtml });
    setNote(`${j.label} job filled in. Change anything that is not right.`);
  };

  const fromOldJob = (id: string) => {
    const j = oldJobs.find((x) => x.id === id);
    if (!j) return;
    fill({
      title: j.title, company: j.company, area: j.area ?? 'Abu Dhabi', employmentType: j.employmentType, remoteType: j.remoteType,
      industry: j.industry ?? '', experienceLevel: j.experienceLevel ?? 'any', skillsInput: (j.skills ?? []).join(', '),
      descriptionHtml: j.descriptionHtml || writePlain(j.description), salaryMin: j.salaryMin?.toString() ?? '', salaryMax: j.salaryMax?.toString() ?? '',
      salaryVisible: j.salaryVisible, applyMethod: j.applyMethod, applyPhone: j.applyPhone ?? '', applyEmail: j.applyEmail ?? '', applyUrl: j.applyUrl ?? '',
    });
    setNote('Old job copied. Check the details and the last date.');
  };

  const saveDraft = () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(values));
      setNote('Draft saved on this device.');
    } catch {
      setNote('This browser could not save the draft.');
    }
  };
  const dropDraft = () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
    setDraft(null);
  };
  const useDraft = () => {
    try { fill(JSON.parse(draft!) as Partial<typeof values>); } catch {}
    setDraft(null);
    setNote('Draft opened.');
  };

  const filled = title.trim().length > 1 && description.trim().length >= 20;
  const tips = advertTips({ title, description, salaryShown: salaryVisible && !!(salaryMin || salaryMax), area });
  const warnings = scamWarnings(`${title}\n${description}`);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 2 || company.trim().length < 2 || description.trim().length < 20) {
      setFormError('Fill in a title, company, and a description of at least 20 characters.');
      return;
    }
    if (applyMethod === 'email' && !applyEmail.trim()) {
      setFormError('Add an application email, or choose a different apply method.');
      return;
    }
    if (applyMethod === 'external_url' && !applyUrl.trim()) {
      setFormError('Add an application URL, or choose a different apply method.');
      return;
    }

    if (applyMethod === 'phone' && !normalizeUaeMobile(applyPhone)) {
      setFormError('Add a UAE mobile number for applicants, like 050 123 4567.');
      return;
    }
    if (!preview) {
      setPreview(true);
      return;
    }

    try {
      const result = await createJob.mutateAsync({
        title: title.trim(),
        company: company.trim(),
        area: area.trim() || 'Abu Dhabi',
        employmentType,
        remoteType,
        industry: industry.trim() || undefined,
        experienceLevel,
        skills: skillsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 20),
        description: description.trim(),
        descriptionHtml: descriptionHtml.trim() || undefined,
        salaryMin: salaryMin ? Number(salaryMin) : undefined,
        salaryMax: salaryMax ? Number(salaryMax) : undefined,
        salaryVisible,
        applyMethod,
        applyEmail: applyMethod === 'email' ? applyEmail.trim() : undefined,
        applyUrl: applyMethod === 'external_url' ? applyUrl.trim() : undefined,
        applyPhone: applyMethod === 'phone' ? applyPhone : undefined,
        // Open until the end of that day in the UAE.
        expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59+04:00`).toISOString() : undefined,
      });
      dropDraft();
      router.push(`/jobs/${result.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not post the job. Check your inputs.');
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      {draft && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted p-3 text-sm">
          <span className="mr-auto font-medium">You have a saved draft.</span>
          <button type="button" className={CHIP} onClick={useDraft}>Open draft</button>
          <button type="button" className={CHIP} onClick={dropDraft}>Delete draft</button>
        </div>
      )}

      <section aria-label="Quick start" className="flex flex-col gap-3 rounded-xl border border-border bg-muted/50 p-4">
        <h2 className="font-semibold">Quick start</h2>
        <Label htmlFor="message">Paste your WhatsApp job message</Label>
        <textarea id="message" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-lg border border-input bg-background p-3 text-sm" />
        <p className="text-xs text-text-secondary">An AI service may read the message. Phone numbers and emails are removed first.</p>
        <Button type="button" variant="outline" onClick={fromMessage} disabled={readMessage.isPending} className="min-h-11 sm:self-start">{readMessage.isPending ? 'Reading…' : 'Fill the form for me'}</Button>
        <p className="text-sm font-medium">Or choose a ready-made job</p>
        <div className="flex flex-wrap gap-2">
          {JOB_TEMPLATES.map((j) => <button key={j.label} type="button" className={`${CHIP} bg-background`} onClick={() => fromTemplate(j.label)}>{j.label}</button>)}
        </div>
        {oldJobs.length > 0 && (
          <>
            <Label htmlFor="oldJob">Or copy a job you posted before</Label>
            <select id="oldJob" value="" onChange={(e) => fromOldJob(e.target.value)} className={`${SELECT} bg-background`}>
              <option value="">Choose a job</option>
              {oldJobs.map((j) => <option key={j.id} value={j.id}>{j.title} · {j.company}</option>)}
            </select>
          </>
        )}
        {note && <p role="status" className="text-sm font-semibold">{note}</p>}
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="title">Job title</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="company">Company</Label>
          <Input id="company" value={company} onChange={(e) => setCompany(e.target.value)} required />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label>Type</Label>
          <Select value={employmentType} onValueChange={(v) => v && setEmploymentType(v as typeof employmentType)}>
            <SelectTrigger aria-label="Type" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {JOB_TYPE_VALUES.map((t) => (
                <SelectItem key={t} value={t}>{JOB_TYPE_LABELS[t]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Setting</Label>
          <Select value={remoteType} onValueChange={(v) => v && setRemoteType(v as typeof remoteType)}>
            <SelectTrigger aria-label="Setting" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {REMOTE_VALUES.map((r) => (
                <SelectItem key={r} value={r}>{JOB_REMOTE_LABELS[r]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Level</Label>
          <Select value={experienceLevel} onValueChange={(v) => v && setExperienceLevel(v as typeof experienceLevel)}>
            <SelectTrigger aria-label="Level" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {EXPERIENCE_VALUES.map((l) => (
                <SelectItem key={l} value={l}>{EXPERIENCE_LABELS[l]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="area">Area</Label>
          <select id="area" value={area} onChange={(e) => setArea(e.target.value)} className={SELECT}>{['Abu Dhabi', ...NETWORK_AREAS].map((a) => <option key={a}>{a}</option>)}</select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="industry">Industry</Label>
          <select id="industry" value={industry} onChange={(e) => setIndustry(e.target.value)} className={SELECT}><option value="">Choose one</option>{NETWORK_INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="skills">Skills (comma-separated)</Label>
        <Input id="skills" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} placeholder="e.g. Excel, Customer Service" />
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">What is offered? (used when the description is written for you)</legend>
        <div className="grid grid-cols-2 gap-x-3 sm:grid-cols-3">
          {JOB_BENEFITS.map((b) => (
            <label key={b} className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" className="size-5" checked={benefits.includes(b)} onChange={(e) => setBenefits(e.target.checked ? [...benefits, b] : benefits.filter((x) => x !== b))} />
              {b}
            </label>
          ))}
        </div>
        <Label htmlFor="hours">Working hours</Label>
        <Input id="hours" value={hours} onChange={(e) => setHours(e.target.value)} maxLength={80} placeholder="e.g. 9 am to 6 pm, Sunday off" />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="min-h-11" onClick={() => { setBefore(descriptionHtml); fill({ descriptionHtml: writeDescription({ title, company, area, hours, benefits, skills: skillsInput }) }); }}>Write the description for me</Button>
          {before !== null && <Button type="button" variant="ghost" className="min-h-11" onClick={() => { fill({ descriptionHtml: before }); setBefore(null); }}>Undo</Button>}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">Description</Label>
        <RichTextEditor value={descriptionHtml} onChange={setDescriptionHtml} maxLength={8000} placeholder="Describe the role, responsibilities, and requirements…" ariaLabel="Job description" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="salaryMin">Min salary</Label>
          <Input id="salaryMin" type="number" min={0} value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="salaryMax">Max salary (AED/month)</Label>
          <Input id="salaryMax" type="number" min={0} value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} />
        </div>
        <div className="flex items-center gap-2 pt-6">
          <Checkbox id="salaryVisible" checked={salaryVisible} onCheckedChange={(c) => setSalaryVisible(c === true)} />
          <Label htmlFor="salaryVisible" className="font-normal">Show salary publicly</Label>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label>Apply method</Label>
          <Select value={applyMethod} onValueChange={(v) => v && setApplyMethod(v as typeof applyMethod)}>
            <SelectTrigger aria-label="Apply method" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {(['phone', 'internal', 'email', 'external_url'] as const).map((m) => (
                <SelectItem key={m} value={m}>{APPLY_METHOD_LABELS[m]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {applyMethod === 'phone' && (
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="applyPhone">WhatsApp / mobile number</Label>
            <Input id="applyPhone" type="tel" inputMode="tel" value={applyPhone} onChange={(e) => setApplyPhone(e.target.value)} placeholder="050 123 4567" />
          </div>
        )}
        {applyMethod === 'email' && (
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="applyEmail">Application email</Label>
            <Input id="applyEmail" type="email" value={applyEmail} onChange={(e) => setApplyEmail(e.target.value)} />
          </div>
        )}
        {applyMethod === 'external_url' && (
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="applyUrl">Application URL</Label>
            <Input id="applyUrl" type="url" value={applyUrl} onChange={(e) => setApplyUrl(e.target.value)} />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5 sm:w-1/3">
        <Label htmlFor="expiresAt">Last date to apply (optional, else 60 days)</Label>
        <Input id="expiresAt" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
      </div>

      {preview && (
        <section aria-label="Preview" className="rounded-xl border-2 border-dashed border-border p-4">
          <p className="text-sm font-semibold text-text-secondary">Preview. Check it, then send.</p>
          <h2 className="mt-1 text-lg font-bold break-words">{title}</h2>
          <p className="text-sm break-words">{company} · {area} · {JOB_TYPE_LABELS[employmentType]} · {JOB_REMOTE_LABELS[remoteType]}{industry && ` · ${industry}`}</p>
          {salaryVisible && (salaryMin || salaryMax) && <p className="text-sm">AED {[salaryMin, salaryMax].filter(Boolean).join(' to ')} a month</p>}
          <p className="mt-2 text-sm break-words whitespace-pre-line">{description}</p>
          <p className="mt-2 text-sm font-semibold break-all">Apply: {APPLY_METHOD_LABELS[applyMethod]} {applyMethod === 'phone' ? normalizeUaeMobile(applyPhone) : applyMethod === 'email' ? applyEmail : applyMethod === 'external_url' ? applyUrl : ''}</p>
        </section>
      )}

      {warnings.length > 0 && (
        <div role="alert" className="rounded-xl border border-[#f2c14e] bg-[#fff8e1] p-3 text-sm text-[#4a3500]">
          <p className="font-semibold">Please check before sending</p>
          <ul className="list-disc pl-5">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      )}
      {filled && (
        <div aria-label="Advert check" role="group" className="rounded-xl border border-border p-3 text-sm">
          <p className="font-semibold">{tips.length === 0 ? 'Good advert.' : 'Tips to get more applicants'}</p>
          {tips.length > 0 && <ul className="list-disc pl-5">{tips.map((x) => <li key={x}>{x}</li>)}</ul>}
        </div>
      )}

      {formError && <p role="alert" className="text-sm text-error">{formError}</p>}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit" disabled={createJob.isPending} className="min-h-11 w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto">
          {createJob.isPending ? 'Sending...' : preview ? (isAdmin ? 'Publish job' : 'Send for approval') : 'Preview'}
        </Button>
        <Button type="button" variant="outline" onClick={saveDraft} className="min-h-11 w-full sm:w-auto">Save draft</Button>
      </div>
    </form>
  );
}
