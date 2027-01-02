import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { BookOpen, Building2 } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ProseMarkdown } from '@/components/ui/prose-markdown';
import { CaseStudyGallery } from '@/components/business-directory/case-study-gallery';
import { getServerCaller } from '@/lib/trpc/server';

export const metadata: Metadata = { title: 'Case Study | Abudhabi Malayalees' };

// Business Directory Phase 1.4 task 3 — dedicated detail route, public,
// published-only (businesses.getCaseStudy 404s otherwise — same as
// businesses.getById not existing/unpublished, so `notFound()` covers
// both "wrong business" and "wrong/unpublished slug" identically).
export default async function CaseStudyDetailPage({ params }: { params: Promise<{ id: string; slug: string }> }) {
  const { id, slug } = await params;
  const caller = await getServerCaller();

  const business = await caller.businesses.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!business) notFound();

  const caseStudy = await caller.businesses.getCaseStudy({ slug }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!caseStudy || caseStudy.businessId !== id) notFound();

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <Link href={`/business-directory/${id}/case-studies`} className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to {business.name}&apos;s case studies
          </Link>

          <article className="mt-6 flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
            {caseStudy.featuredImageUrl ? (
              <Image
                src={caseStudy.featuredImageUrl}
                alt={caseStudy.title}
                width={800}
                height={450}
                sizes="(max-width: 640px) 100vw, 700px"
                className="-mx-6 -mt-6 aspect-video w-[calc(100%+3rem)] object-cover sm:-mx-8 sm:-mt-8 sm:w-[calc(100%+4rem)]"
              />
            ) : (
              <div className="-mx-6 -mt-6 flex aspect-video w-[calc(100%+3rem)] items-center justify-center bg-gold/10 text-gold sm:-mx-8 sm:-mt-8 sm:w-[calc(100%+4rem)]">
                <BookOpen className="size-10" strokeWidth={1.5} />
              </div>
            )}

            <span className="flex w-fit items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-text-secondary">
              <Building2 className="size-3.5" />
              {business.name}
            </span>
            <h1 className="font-heading text-2xl font-semibold text-foreground">{caseStudy.title}</h1>
            {caseStudy.clientName && (
              <p className="text-sm text-text-secondary">
                {caseStudy.clientName}
                {caseStudy.clientIndustry ? ` · ${caseStudy.clientIndustry}` : ''}
              </p>
            )}

            <CaseStudyGallery photos={caseStudy.galleryPhotos} title={caseStudy.title} />

            <div>
              <h2 className="font-heading text-lg font-semibold text-foreground">The Challenge</h2>
              <ProseMarkdown content={caseStudy.challengeSection} />
            </div>
            <div>
              <h2 className="font-heading text-lg font-semibold text-foreground">The Solution</h2>
              <ProseMarkdown content={caseStudy.solutionSection} />
            </div>
            <div>
              <h2 className="font-heading text-lg font-semibold text-foreground">The Results</h2>
              <ProseMarkdown content={caseStudy.resultsSection} />
            </div>
          </article>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
