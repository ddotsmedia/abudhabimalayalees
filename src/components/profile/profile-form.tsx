'use client';

import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, UserRound } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { RichTextEditor } from '@/components/editor/rich-text-editor';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UAE_AREA_VALUES } from '@/server/db/schema/enums';
import { normalizeUaeMobile, MOBILE_ERROR } from '@/lib/uae-phone';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type MemberProfile = {
  name: string;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  occupation: string | null;
  company: string | null;
  uaeArea: string | null;
  keralaDistrict: string | null;
  joinedYear: number | null;
  bio: string | null;
  bioHtml: string | null;
  education: string | null;
  experience: string | null;
  showOnDirectory: boolean;
  photo: string | null;
  photoAltText: string | null;
  careerLevel: CareerLevel | null;
};

// Outer component only handles fetching — the actual form only ever
// mounts once the query has resolved, so its initial state can be
// computed directly from props at mount time instead of copied in via
// a useEffect (which would fire a second, cascading render on every
// load — the lint rule this codebase enforces flags that pattern
// specifically). See BLOCKERS.md.
export function ProfileForm() {
  const { data: session } = authClient.useSession();
  const { data: profile, isLoading } = trpc.members.getOwnProfile.useQuery();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <Skeleton className="size-24 rounded-full" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <ProfileFormFields
      profile={profile ?? null}
      fallbackName={session?.user?.name ?? ''}
      fallbackEmail={session?.user?.email ?? ''}
    />
  );
}

function ProfileFormFields({
  profile,
  fallbackName,
  fallbackEmail,
}: {
  profile: MemberProfile | null;
  fallbackName: string;
  fallbackEmail: string;
}) {
  const utils = trpc.useUtils();
  const saveProfile = trpc.members.updateOwnProfile.useMutation({
    onSuccess: () => utils.members.getOwnProfile.invalidate(),
  });

  const [name, setName] = useState(profile?.name ?? fallbackName);
  const [email, setEmail] = useState(profile?.email ?? fallbackEmail);
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(profile?.whatsapp ?? '');
  const [occupation, setOccupation] = useState(profile?.occupation ?? '');
  const [company, setCompany] = useState(profile?.company ?? '');
  const [uaeArea, setUaeArea] = useState<(typeof UAE_AREA_VALUES)[number] | ''>(
    (profile?.uaeArea as (typeof UAE_AREA_VALUES)[number]) ?? ''
  );
  const [keralaDistrict, setKeralaDistrict] = useState(profile?.keralaDistrict ?? '');
  const [joinedYear, setJoinedYear] = useState(profile?.joinedYear ? String(profile.joinedYear) : '');
  // PWA & Rich Text Phase 3 — replaces plain `bio` state with the new
  // RichTextEditor's HTML output, seeded from the previously-saved
  // `bioHtml` when present, else wrapping the legacy plain `bio` in a
  // single paragraph so an existing plain-text bio still shows up
  // correctly in the new editor rather than appearing empty.
  const [bioHtml, setBioHtml] = useState(profile?.bioHtml ?? (profile?.bio ? `<p>${profile.bio.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>` : ''));
  const [education, setEducation] = useState(profile?.education ?? '');
  const [experience, setExperience] = useState(profile?.experience ?? '');
  const [showOnDirectory, setShowOnDirectory] = useState(profile?.showOnDirectory ?? true);
  const [photoPreview, setPhotoPreview] = useState<string | null>(profile?.photo ?? null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onPhotoChange = (file: File | null) => {
    setFormError(null);
    if (!file) return;
    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setFormError('Photo must be JPEG, PNG, GIF, or WebP.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setFormError('Photo must be 5MB or smaller.');
      return;
    }
    setPhotoPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaved(false);

    if (name.trim().length < 1) {
      setFormError('Add your name.');
      return;
    }

    // Same UAE mobile rule the server enforces; checked here so the member
    // sees the message next to the form instead of a generic save error.
    const phoneValue = phone.trim() ? normalizeUaeMobile(phone.trim()) : null;
    const whatsappValue = whatsapp.trim() ? normalizeUaeMobile(whatsapp.trim()) : null;
    if ((phone.trim() && !phoneValue) || (whatsapp.trim() && !whatsappValue)) {
      setFormError(MOBILE_ERROR);
      return;
    }

    const file = fileInputRef.current?.files?.[0];

    try {
      await saveProfile.mutateAsync({
        name: name.trim(),
        email: email.trim() || undefined,
        phone: phoneValue ?? undefined,
        whatsapp: whatsappValue ?? undefined,
        occupation: occupation.trim() || undefined,
        company: company.trim() || undefined,
        uaeArea: uaeArea || undefined,
        keralaDistrict: keralaDistrict.trim() || undefined,
        joinedYear: joinedYear ? Number(joinedYear) : undefined,
        bioHtml: bioHtml.trim() || undefined,
        education: education.trim() || undefined,
        experience: experience.trim() || undefined,
        showOnDirectory,
        photo: file
          ? { filename: file.name, contentType: file.type as (typeof ACCEPTED_TYPES)[number], dataBase64: await fileToBase64(file) }
          : undefined,
      });
      setSaved(true);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save your profile. Check your inputs.');
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      {!profile && (
        <p className="rounded-lg bg-gold/10 px-3 py-2 text-sm text-foreground/90">
          You don&apos;t have a directory profile yet — fill this in and save to create one.
        </p>
      )}

      <div className="flex items-center gap-4">
        <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
          {photoPreview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview or local-storage upload, no configured image domain to optimize against
            <img src={photoPreview} alt={profile?.photoAltText || name || 'Profile photo'} className="size-full object-cover" />
          ) : (
            <UserRound className="size-10" strokeWidth={1.5} />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Label htmlFor="photo">Photo</Label>
          <input
            id="photo"
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)}
            className="w-full min-w-0 text-sm text-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-gold/10 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-gold"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Label htmlFor="name">Name</Label>
            {profile?.careerLevel && (
              <span className="rounded-full bg-gold px-1.5 py-0.5 text-[0.65rem] font-medium text-gold-foreground">
                {CAREER_LEVEL_LABELS[profile.careerLevel]}
              </span>
            )}
          </div>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="whatsapp">WhatsApp</Label>
          <Input id="whatsapp" type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="occupation">Occupation</Label>
          <Input id="occupation" value={occupation} onChange={(e) => setOccupation(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="company">Company</Label>
          <Input id="company" value={company} onChange={(e) => setCompany(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="uaeArea">UAE area</Label>
          <Select value={uaeArea} onValueChange={(v) => setUaeArea((v as typeof uaeArea) || '')}>
            <SelectTrigger id="uaeArea" className="w-full">
              <SelectValue placeholder="Choose an area" />
            </SelectTrigger>
            <SelectContent>
              {UAE_AREA_VALUES.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="keralaDistrict">Home place, state and country</Label>
          <Input id="keralaDistrict" value={keralaDistrict} onChange={(e) => setKeralaDistrict(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="joinedYear">Member since (year)</Label>
          <Input
            id="joinedYear"
            type="number"
            min={1900}
            max={new Date().getFullYear()}
            value={joinedYear}
            onChange={(e) => setJoinedYear(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="bio">Bio</Label>
        <RichTextEditor value={bioHtml} onChange={setBioHtml} maxLength={4000} placeholder="Tell the community about yourself…" ariaLabel="Bio" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="education">Education</Label>
        <Textarea id="education" value={education} onChange={(e) => setEducation(e.target.value)} rows={2} maxLength={2000} placeholder="Degree, institution, year" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="experience">Work experience</Label>
        <Textarea id="experience" value={experience} onChange={(e) => setExperience(e.target.value)} rows={2} maxLength={2000} placeholder="Roles, companies, years" />
      </div>

      <div className="flex items-center gap-2">
        <Checkbox id="showOnDirectory" checked={showOnDirectory} onCheckedChange={(c) => setShowOnDirectory(c === true)} />
        <Label htmlFor="showOnDirectory" className="font-normal">
          Show my profile on the public directory
        </Label>
      </div>

      {formError && (
        <p role="alert" className="text-sm text-error">
          {formError}
        </p>
      )}
      {saved && (
        <p aria-live="polite" className="flex items-center gap-1.5 text-sm text-success">
          <CheckCircle2 className="size-4" />
          Profile saved.
        </p>
      )}

      <Button type="submit" disabled={saveProfile.isPending} className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto sm:self-start">
        {saveProfile.isPending ? 'Saving...' : 'Save profile'}
      </Button>
    </form>
  );
}
