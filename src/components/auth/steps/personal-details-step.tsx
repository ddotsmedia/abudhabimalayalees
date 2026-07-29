'use client';

import { useRef, useState } from 'react';
import { Sparkles, Store } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { PhotoCropModal, type CroppedPhoto } from '@/components/profile/photo-crop-modal';
import { UAE_AREA_VALUES, RELOCATION_PREFERENCE_VALUES } from '@/server/db/schema/enums';
import { useRegistrationWizardStore } from '@/lib/stores/registration-wizard-store';
import type { StepProps } from './types';

const RELOCATION_LABELS: Record<(typeof RELOCATION_PREFERENCE_VALUES)[number], string> = {
  local: 'Living in the UAE',
  open_to_relocate: 'Open to relocate',
  remote_only: 'Remote only',
};

const BIO_MIN = 20;

// Advanced Professional Registration Form — Step 3. `occupation` doubles
// as this task's "Professional headline" (see members.ts schema
// comment); `professionalSummary` backs the "Bio/About" field, reusing
// `profile.generateProfileSummary`'s existing AI-preview endpoint for
// the "AI suggests bio" feature rather than a new Claude call — that
// procedure already generates from occupation/company/skills/career
// level exactly the way this step's own data is shaped. Photo reuses
// `PhotoCropModal` (Registration Phase 2.3) wholesale, same 400x400
// JPEG crop flow `/complete-profile` already uses.
export function PersonalDetailsStep({ onNext, onBack }: StepProps) {
  // `profile.data` is only used in these lazy initializers, so it only
  // ever prefills a field on this component's very first render (the
  // normal case, since step 3 mounts straight after step 1/2 in the
  // same sitting). A visitor who abandons mid-step-3 and returns later
  // sees blank fields here rather than a re-fetched prefill — accepted
  // as a known gap rather than adding render-phase state-sync machinery
  // for what's otherwise a linear, single-sitting wizard.
  const profile = trpc.members.getOwnProfile.useQuery();
  const resumeExtracted = useRegistrationWizardStore((s) => s.resumeExtracted);
  const markSaved = useRegistrationWizardStore((s) => s.markSaved);

  const [name, setName] = useState(() => profile.data?.name ?? resumeExtracted?.name ?? '');
  const [headline, setHeadline] = useState(() => profile.data?.occupation ?? resumeExtracted?.headline ?? resumeExtracted?.currentTitle ?? '');
  const [phone, setPhone] = useState(() => profile.data?.phone ?? resumeExtracted?.phone ?? '');
  const [uaeArea, setUaeArea] = useState(profile.data?.uaeArea ?? undefined);
  const [relocation, setRelocation] = useState(profile.data?.relocationPreference ?? undefined);
  const [bio, setBio] = useState(() => profile.data?.professionalSummary ?? resumeExtracted?.summary ?? '');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [croppedPhoto, setCroppedPhoto] = useState<CroppedPhoto | null>(null);
  const [photoAltText, setPhotoAltText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const updateProfile = trpc.members.updateCompleteProfile.useMutation();
  const generateSummary = trpc.profile.generateProfileSummary.useMutation();

  async function onGetBioSuggestion() {
    const result = await generateSummary.mutateAsync({});
    setBio(result.summary);
  }

  async function onContinue() {
    setError(null);
    if (name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (croppedPhoto && !photoAltText.trim()) {
      setError('Add a short description of your photo.');
      return;
    }

    await updateProfile.mutateAsync({
      occupation: headline.trim() || undefined,
      phone: phone.trim() || undefined,
      uaeArea,
      relocationPreference: relocation,
      professionalSummary: bio.trim() || undefined,
      // `careerLevel`/`lookingFor`/`interestsAreas` predate this wizard
      // and use "omitted = clear the field" semantics for
      // /complete-profile's own single-page form (which always resends
      // its whole local state). This step doesn't render those 3
      // fields at all, so it must explicitly resend step 1's already-
      // saved `careerLevel` here — otherwise this call's own omission
      // would silently null it back out. See updateCompleteProfile's
      // own comment on why the *new* wizard fields use different
      // (leave-untouched-if-absent) semantics instead.
      careerLevel: profile.data?.careerLevel ?? undefined,
      lookingFor: profile.data?.lookingFor ?? undefined,
      interestsAreas: profile.data?.interestsAreas ?? undefined,
      ...(croppedPhoto ? { photo: croppedPhoto, photoAltText: photoAltText.trim() } : {}),
      registrationStep: 3,
    });
    markSaved();
    onNext();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex size-20 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold"
        >
          {croppedPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element -- local base64 preview, not a stored/optimizable URL yet
            <img src={`data:image/jpeg;base64,${croppedPhoto.dataBase64}`} alt="Your profile photo preview" className="size-full object-cover" />
          ) : (
            <Store className="size-7" strokeWidth={1.5} />
          )}
        </button>
        <button type="button" onClick={() => fileInputRef.current?.click()} className="text-xs font-medium text-gold-text hover:underline">
          Upload photo
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) setPhotoFile(file);
          }}
        />
        {croppedPhoto && (
          <div className="w-full max-w-xs">
            <Label htmlFor="photo-alt">Describe your photo</Label>
            <Input id="photo-alt" value={photoAltText} onChange={(e) => setPhotoAltText(e.target.value)} placeholder="e.g. Headshot smiling at the camera" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="pd-name">Full name</Label>
        <Input id="pd-name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="pd-headline">Professional headline</Label>
        <Input id="pd-headline" placeholder="e.g. Full Stack Developer" value={headline} onChange={(e) => setHeadline(e.target.value)} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="pd-phone">Phone</Label>
        <Input id="pd-phone" placeholder="+971 5X XXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Area</Label>
        <div className="flex flex-wrap gap-1.5">
          {UAE_AREA_VALUES.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => setUaeArea(area)}
              className="rounded-full border px-2.5 py-1 text-xs font-medium"
              style={uaeArea === area ? { borderColor: 'var(--gold)', color: 'var(--gold-text)' } : { borderColor: 'var(--border)' }}
            >
              {area}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Current status</Label>
        <div className="flex flex-wrap gap-1.5">
          {RELOCATION_PREFERENCE_VALUES.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setRelocation(option)}
              className="rounded-full border px-2.5 py-1 text-xs font-medium"
              style={relocation === option ? { borderColor: 'var(--gold)', color: 'var(--gold-text)' } : { borderColor: 'var(--border)' }}
            >
              {RELOCATION_LABELS[option]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="pd-bio">Bio / About</Label>
          <button type="button" onClick={onGetBioSuggestion} disabled={generateSummary.isPending} className="flex items-center gap-1 text-xs font-medium text-gold-text hover:underline disabled:opacity-50">
            <Sparkles className="size-3" />
            {generateSummary.isPending ? 'Thinking...' : 'Get AI suggestion'}
          </button>
        </div>
        <Textarea id="pd-bio" rows={4} maxLength={500} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="A few sentences about your professional background..." />
        <p className="text-xs text-text-secondary">
          {bio.length}/500 characters{bio.length >= BIO_MIN && bio.length <= 350 ? ' — looks professional' : ''}
        </p>
        {generateSummary.error && <p className="text-xs text-error">{generateSummary.error.message}</p>}
      </div>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        {onBack && (
          <Button type="button" variant="outline" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="button" disabled={updateProfile.isPending} onClick={onContinue} className="ml-auto bg-gold text-gold-foreground hover:bg-gold/85">
          {updateProfile.isPending ? 'Saving...' : 'Continue'}
        </Button>
      </div>

      {photoFile && (
        <PhotoCropModal
          file={photoFile}
          onCancel={() => setPhotoFile(null)}
          onConfirm={(result) => {
            setCroppedPhoto(result);
            setPhotoFile(null);
          }}
        />
      )}
    </div>
  );
}
