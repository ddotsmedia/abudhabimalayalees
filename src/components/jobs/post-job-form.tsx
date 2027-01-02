'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { RichTextEditor } from '@/components/editor/rich-text-editor';
import { htmlToPlainText } from '@/lib/sanitize-html';
import { normalizeUaeMobile } from '@/lib/uae-phone';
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

const SELECT = 'min-h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm';

export function PostJobForm() {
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
      router.push(`/jobs/${result.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not post the job. Check your inputs.');
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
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

      {formError && <p role="alert" className="text-sm text-error">{formError}</p>}

      <Button type="submit" disabled={createJob.isPending} className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto sm:self-start">
        {createJob.isPending ? 'Sending...' : preview ? 'Send for approval' : 'Preview'}
      </Button>
    </form>
  );
}
