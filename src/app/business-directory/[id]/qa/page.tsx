import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { HelpCircle } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { buildFaqSchema, safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';
import { AskQuestionForm } from '@/components/business-directory/ask-question-form';

// SEO Phase 7.2 task 2 — the presupposed "/business-directory/[id]/qa
// page" this brief's task 2 assumes already exists (see BLOCKERS.md —
// no Q&A feature existed anywhere in this app before this phase).
// Modeled directly on the sibling `/case-studies` subpage (same
// back-link + h1 + list shape).
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const caller = await getServerCaller();
  const business = await caller.businesses.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!business) return { title: 'Business not found | Abudhabi Malayalees' };
  return { title: `Questions & Answers — ${business.name} | Abudhabi Malayalees` };
}

export default async function BusinessQaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const caller = await getServerCaller();

  const business = await caller.businesses.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!business) notFound();

  const qa = await caller.businesses.getQA({ businessId: id });
  // SEO Phase 7.2 task 3/5 — FAQPage schema only when there's at least
  // one real answered question, same "don't emit a schema block with an
  // empty mainEntity array" convention every other conditional JSON-LD
  // block in this app already follows (e.g. buildServiceSchema's own
  // omit-if-absent fields).
  const faqSchema = qa.length > 0 ? safeBuildSchema(() => buildFaqSchema(qa)) : null;

  return (
    <>
      {faqSchema && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(faqSchema)} />}
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
          <Link href={`/business-directory/${id}`} className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to {business.name}
          </Link>
          <h1 className="mt-4 font-heading text-2xl font-semibold text-foreground sm:text-3xl">Questions & Answers</h1>
          <p className="mt-1 text-text-secondary">Answered by {business.name}.</p>

          <div className="mt-8 rounded-lg border border-border bg-card p-6">
            <AskQuestionForm businessId={id} />
          </div>

          {qa.length === 0 ? (
            <div className="mt-8 flex flex-col items-center gap-3 py-16 text-center">
              <HelpCircle className="size-10 text-text-secondary" strokeWidth={1.5} />
              <p className="text-text-secondary">No questions answered yet — be the first to ask.</p>
            </div>
          ) : (
            <div className="mt-8 flex flex-col gap-4">
              {qa.map((item) => (
                <div key={item.id} className="rounded-lg border border-border bg-card p-5">
                  <h2 className="flex items-start gap-2 font-heading text-base font-semibold text-foreground">
                    <HelpCircle className="mt-0.5 size-4 shrink-0 text-gold" strokeWidth={1.75} />
                    {item.question}
                  </h2>
                  <p className="mt-2 pl-6 text-sm whitespace-pre-line text-text-secondary">{item.answerText}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
