import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { BookOpen } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';

export const metadata: Metadata = { title: 'Case Studies | Abudhabi Malayalees' };

// Business Directory Phase 1.4 task 3 — public, published-only list.
export default async function CaseStudiesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const caller = await getServerCaller();

  const business = await caller.businesses.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!business) notFound();

  const caseStudies = await caller.businesses.getCaseStudies({ businessId: id });

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
          <Link href={`/business-directory/${id}`} className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to {business.name}
          </Link>
          <h1 className="mt-4 font-heading text-2xl font-semibold text-foreground sm:text-3xl">Case Studies</h1>
          <p className="mt-1 text-text-secondary">Success stories from {business.name}.</p>

          {caseStudies.length === 0 ? (
            <div className="mt-12 flex flex-col items-center gap-3 py-16 text-center">
              <BookOpen className="size-10 text-text-secondary" strokeWidth={1.5} />
              <p className="text-text-secondary">No case studies published yet.</p>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {caseStudies.map((cs) => (
                <Link
                  key={cs.id}
                  href={`/business-directory/${id}/case-study/${cs.slug}`}
                  className="flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="relative aspect-video bg-gold/10">
                    {cs.featuredImageUrl ? (
                      <Image src={cs.featuredImageUrl} alt={cs.title} fill sizes="400px" className="object-cover" />
                    ) : (
                      <div className="flex size-full items-center justify-center text-gold">
                        <BookOpen className="size-8" strokeWidth={1.5} />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-1 p-4">
                    <p className="font-heading text-base font-semibold text-foreground">{cs.title}</p>
                    {cs.clientName && (
                      <p className="text-sm text-text-secondary">
                        {cs.clientName}
                        {cs.clientIndustry ? ` · ${cs.clientIndustry}` : ''}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
