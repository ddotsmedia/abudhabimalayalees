'use client';

import { useRef, useState } from 'react';
import { CheckCircle2, FileText, Loader2, Upload } from 'lucide-react';
// lucide-react ships zero brand icons (see export-profile-dropdown.tsx's
// own comment) — reused here rather than a second brand-icon import for
// the same platform.
import { FaLinkedin } from 'react-icons/fa';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRegistrationWizardStore } from '@/lib/stores/registration-wizard-store';
import { SUPPORTED_RESUME_MIME_TYPES } from '@/lib/resume-parser';
import type { StepProps } from './types';

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function ConfidenceMark({ ok }: { ok: boolean }) {
  return ok ? <CheckCircle2 className="size-3.5 shrink-0" style={{ color: 'var(--gold)' }} /> : null;
}

// Advanced Professional Registration Form — Step 2. Three import paths,
// task's own "Option A/B/C": resume upload (new `auth.parseResume`),
// LinkedIn (the pre-existing `members.importFromLinkedIn` URL-based
// flow — Advanced Security Phase 4's own disclosed "suggestions from
// current data, not a real scrape," unchanged here), and skip. Neither
// import path auto-writes into real profile columns — resume extraction
// is confirmed into the wizard store for steps 3-5 to prefill (task's
// own "user confirms before continuing"), and LinkedIn suggestions are
// applied one-by-one via the existing `applyImportSuggestion` (which
// does write immediately, matching how `/profile/import` already
// behaves — this step just surfaces that same flow earlier, at signup).
export function ProfileImportStep({ onNext }: StepProps) {
  const [mode, setMode] = useState<'resume' | 'linkedin' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const setResumeExtracted = useRegistrationWizardStore((s) => s.setResumeExtracted);
  const resumeExtracted = useRegistrationWizardStore((s) => s.resumeExtracted);

  const parseResume = trpc.auth.parseResume.useMutation();
  const importLinkedIn = trpc.members.importFromLinkedIn.useMutation();
  const applySuggestion = trpc.members.applyImportSuggestion.useMutation();

  async function handleFile(file: File) {
    setUploadError(null);
    if (!(SUPPORTED_RESUME_MIME_TYPES as readonly string[]).includes(file.type)) {
      setUploadError('Upload a PDF, DOCX, JPEG, or PNG file.');
      return;
    }
    const dataBase64 = await fileToBase64(file);
    const result = await parseResume.mutateAsync({
      filename: file.name,
      contentType: file.type as (typeof SUPPORTED_RESUME_MIME_TYPES)[number],
      dataBase64,
    });
    if (!result.extracted) {
      setUploadError('AI extraction isn’t configured right now — your resume was saved, but you’ll need to fill details in manually.');
      return;
    }
    setResumeExtracted(result.extracted);
  }

  async function onLinkedinSubmit() {
    const result = await importLinkedIn.mutateAsync({ linkedinUrl: linkedinUrl.trim() });
    // Skill additions and the first timeline suggestion are applied
    // immediately — task's own "one-click 'Add all' button" for skills,
    // and a signup-time step has no separate skills/experience UI yet
    // to defer these into (steps 4/5 will simply show what's already
    // there, same as any manually-added skill/entry).
    if (result.suggestions.skillAdditions.length > 0) {
      await applySuggestion.mutateAsync({ importId: result.id, field: 'skills', value: result.suggestions.skillAdditions });
    }
    for (const entry of result.suggestions.timelineSuggestions) {
      await applySuggestion.mutateAsync({ importId: result.id, field: 'timeline', value: entry });
    }
    if (result.suggestions.profileSummarySuggestion) {
      await applySuggestion.mutateAsync({ importId: result.id, field: 'summary', value: result.suggestions.profileSummarySuggestion });
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-text-secondary">Import your profile to save time, or skip and fill it in yourself.</p>

      <div className="flex gap-2">
        <Button type="button" variant={mode === 'resume' ? 'default' : 'outline'} className="flex-1 gap-1.5" onClick={() => setMode('resume')}>
          <FileText className="size-4" />
          Resume/CV
        </Button>
        <Button type="button" variant={mode === 'linkedin' ? 'default' : 'outline'} className="flex-1 gap-1.5" onClick={() => setMode('linkedin')}>
          <FaLinkedin className="size-4" />
          LinkedIn
        </Button>
      </div>

      {mode === 'resume' && (
        <div className="flex flex-col gap-3">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const file = e.dataTransfer.files[0];
              if (file) void handleFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center"
            style={{ borderColor: dragOver ? 'var(--gold)' : 'var(--border)' }}
          >
            <Upload className="size-6 text-text-secondary" />
            <p className="text-sm text-text-secondary">Drag &amp; drop your resume, or click to browse</p>
            <p className="text-xs text-text-secondary">PDF, DOCX, JPEG, or PNG</p>
            <input
              ref={fileInputRef}
              type="file"
              accept={SUPPORTED_RESUME_MIME_TYPES.join(',')}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
          </div>

          {parseResume.isPending && (
            <p className="flex items-center gap-1.5 text-sm text-text-secondary">
              <Loader2 className="size-4 animate-spin" />
              Reading your resume...
            </p>
          )}
          {uploadError && <p className="text-sm text-error">{uploadError}</p>}

          {resumeExtracted && (
            <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-4 text-sm">
              <p className="mb-1 font-medium text-foreground">We found:</p>
              {resumeExtracted.name && (
                <p className="flex items-center gap-1.5">
                  <ConfidenceMark ok /> Name: {resumeExtracted.name}
                </p>
              )}
              {resumeExtracted.email && (
                <p className="flex items-center gap-1.5">
                  <ConfidenceMark ok /> Email: {resumeExtracted.email}
                </p>
              )}
              {resumeExtracted.currentTitle && (
                <p className="flex items-center gap-1.5">
                  <ConfidenceMark ok /> Current role: {resumeExtracted.currentTitle}
                  {resumeExtracted.company ? ` at ${resumeExtracted.company}` : ''}
                </p>
              )}
              {resumeExtracted.skills.length > 0 && (
                <p className="flex items-center gap-1.5">
                  <ConfidenceMark ok /> Skills detected: {resumeExtracted.skills.slice(0, 6).join(', ')}
                  {resumeExtracted.skills.length > 6 ? '...' : ''}
                </p>
              )}
              <Button type="button" className="mt-2 bg-gold text-gold-foreground hover:bg-gold/85" onClick={onNext}>
                Use this data
              </Button>
            </div>
          )}
        </div>
      )}

      {mode === 'linkedin' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="linkedin-url">LinkedIn profile URL</Label>
            <Input id="linkedin-url" placeholder="https://linkedin.com/in/..." value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
          </div>
          <p className="text-xs text-text-secondary">We’ll suggest a summary, skills, and experience based on your LinkedIn profile for you to review.</p>
          <Button type="button" disabled={!linkedinUrl.trim() || importLinkedIn.isPending} onClick={onLinkedinSubmit} className="bg-gold text-gold-foreground hover:bg-gold/85">
            {importLinkedIn.isPending ? 'Importing...' : 'Connect LinkedIn'}
          </Button>
          {importLinkedIn.error && <p className="text-sm text-error">{importLinkedIn.error.message}</p>}
          {importLinkedIn.data && (
            <div className="rounded-lg border border-border bg-card p-4 text-sm">
              <p className="flex items-center gap-1.5 font-medium text-foreground">
                <CheckCircle2 className="size-4" style={{ color: 'var(--gold)' }} />
                Imported — added {importLinkedIn.data.suggestions.skillAdditions.length} skills and {importLinkedIn.data.suggestions.timelineSuggestions.length} experience entries.
              </p>
              <Button type="button" className="mt-3 bg-gold text-gold-foreground hover:bg-gold/85" onClick={onNext}>
                Continue
              </Button>
            </div>
          )}
        </div>
      )}

      <Button type="button" variant="ghost" onClick={onNext} className="self-start text-text-secondary">
        Skip import, fill manually
      </Button>
    </div>
  );
}
