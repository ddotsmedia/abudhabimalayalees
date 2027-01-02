'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { BookOpen, Plus } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { slugify } from '@/lib/slugify';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_GALLERY_PHOTOS = 8;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type MyBusiness = { id: string; name: string };
type MyCaseStudy = { id: string; title: string; slug: string; isPublished: boolean; createdAt: Date };

// Business Directory Phase 1.4 — "owner submits" half of the workflow.
// Creating one always starts unpublished (see businesses.createCaseStudy);
// this list shows the real moderation status so an owner knows a
// submission is awaiting admin review rather than assuming it's already
// live.
function CaseStudyForm({ businessId, onCreated }: { businessId: string; onCreated: () => void }) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [challenge, setChallenge] = useState('');
  const [solution, setSolution] = useState('');
  const [results, setResults] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientIndustry, setClientIndustry] = useState('');
  const [error, setError] = useState<string | null>(null);
  const featuredImageRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const createCaseStudy = trpc.businesses.createCaseStudy.useMutation({ onSuccess: onCreated });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (challenge.trim().length < 10 || solution.trim().length < 10 || results.trim().length < 10) {
      setError('Challenge, solution, and results each need at least 10 characters.');
      return;
    }

    const galleryFiles = Array.from(galleryRef.current?.files ?? []).slice(0, MAX_GALLERY_PHOTOS);
    for (const f of [...(featuredImageRef.current?.files ?? []), ...galleryFiles]) {
      if (!(ACCEPTED_TYPES as readonly string[]).includes(f.type)) {
        setError('Only JPEG, PNG, GIF, or WebP images are supported.');
        return;
      }
      if (f.size > MAX_IMAGE_BYTES) {
        setError('Each image must be 2MB or smaller.');
        return;
      }
    }

    try {
      const featuredFile = featuredImageRef.current?.files?.[0];
      const featuredImage = featuredFile
        ? { filename: featuredFile.name, contentType: featuredFile.type as (typeof ACCEPTED_TYPES)[number], dataBase64: await fileToBase64(featuredFile) }
        : undefined;
      const galleryPhotos = await Promise.all(
        galleryFiles.map(async (f) => ({ filename: f.name, contentType: f.type as (typeof ACCEPTED_TYPES)[number], dataBase64: await fileToBase64(f) }))
      );

      await createCaseStudy.mutateAsync({
        businessId,
        title: title.trim(),
        slug: slug.trim(),
        challengeSection: challenge.trim(),
        solutionSection: solution.trim(),
        resultsSection: results.trim(),
        clientName: clientName.trim() || undefined,
        clientIndustry: clientIndustry.trim() || undefined,
        featuredImage,
        galleryPhotos: galleryPhotos.length > 0 ? galleryPhotos : undefined,
      });
    } catch {
      // surfaced via createCaseStudy.error below
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cs-title">Title</Label>
        <Input
          id="cs-title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cs-slug">URL slug</Label>
        <Input id="cs-slug" value={slug} onChange={(e) => { setSlug(slugify(e.target.value)); setSlugTouched(true); }} required />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cs-client-name">Client name (optional)</Label>
          <Input id="cs-client-name" value={clientName} onChange={(e) => setClientName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cs-client-industry">Client industry (optional)</Label>
          <Input id="cs-client-industry" value={clientIndustry} onChange={(e) => setClientIndustry(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cs-challenge">The challenge</Label>
        <Textarea id="cs-challenge" value={challenge} onChange={(e) => setChallenge(e.target.value)} rows={3} required />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cs-solution">The solution</Label>
        <Textarea id="cs-solution" value={solution} onChange={(e) => setSolution(e.target.value)} rows={3} required />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cs-results">The results</Label>
        <Textarea id="cs-results" value={results} onChange={(e) => setResults(e.target.value)} rows={3} required />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cs-featured">Featured image (optional)</Label>
        <input id="cs-featured" ref={featuredImageRef} type="file" accept={ACCEPTED_TYPES.join(',')} className="text-sm" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cs-gallery">Gallery photos (optional, up to {MAX_GALLERY_PHOTOS})</Label>
        <input id="cs-gallery" ref={galleryRef} type="file" accept={ACCEPTED_TYPES.join(',')} multiple className="text-sm" />
      </div>

      {(error || createCaseStudy.error) && <p className="text-sm text-error">{error ?? createCaseStudy.error?.message}</p>}

      <Button type="submit" disabled={createCaseStudy.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
        {createCaseStudy.isPending ? 'Submitting...' : 'Submit for approval'}
      </Button>
    </form>
  );
}

function BusinessCaseStudySection({ business }: { business: MyBusiness }) {
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const { data: caseStudies, isLoading } = trpc.businesses.getMyCaseStudies.useQuery({ businessId: business.id });

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>
        <Button size="sm" onClick={() => setOpen(true)} className="bg-gold text-gold-foreground hover:bg-gold/85">
          <Plus className="size-4" />
          New Case Study
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-16 rounded-lg" />
      ) : !caseStudies || caseStudies.length === 0 ? (
        <p className="text-sm text-text-secondary">No case studies yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {(caseStudies as MyCaseStudy[]).map((cs) => (
            <div key={cs.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{cs.title}</p>
                <p className="text-xs text-text-secondary">{new Date(cs.createdAt).toLocaleDateString('en-GB')}</p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${cs.isPublished ? 'bg-success/15 text-success' : 'bg-gold/15 text-gold-text'}`}
              >
                {cs.isPublished ? 'Published' : 'Awaiting approval'}
              </span>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
          <DialogTitle>New case study — {business.name}</DialogTitle>
          <div className="mt-4">
            <CaseStudyForm
              businessId={business.id}
              onCreated={() => {
                utils.businesses.getMyCaseStudies.invalidate({ businessId: business.id });
                setOpen(false);
              }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function BusinessCaseStudiesManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) return <Skeleton className="h-32 rounded-lg" />;

  const businesses = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <BookOpen className="size-8 text-text-secondary" strokeWidth={1.5} />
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
        <BusinessCaseStudySection key={business.id} business={business} />
      ))}
    </div>
  );
}
