import { cache } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CircleAlert } from 'lucide-react';
import { auth } from '@/lib/auth';
import { getQuestion } from '@/lib/ask';
import { langOf, topicOf } from '@/lib/ask-topics';
import { pageMetadata } from '@/lib/page-metadata';
import { showDate } from '@/lib/show-date';
import { getSiteUrl } from '@/lib/sitemap';
import { JsonLd } from '@/components/seo/json-ld';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { AnswerForm, AskRemove } from '@/components/community/ask-form';

type Props = { params: Promise<{ slug: string }> };
const load = cache(getQuestion);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = await load((await params).slug);
  if (!q) return { title: 'Not found | Abudhabi Malayalees', robots: { index: false } };
  const first = q.answers[0]?.text ?? q.details;
  return pageMetadata({ title: q.title, description: (first || `A question about ${topicOf(q.topic).label.toLowerCase()} in Abu Dhabi, from our community.`).replace(/\s+/g, ' ').slice(0, 155), path: `/ask/${q.slug}` });
}

export default async function QuestionPage({ params }: Props) {
  const q = await load((await params).slug);
  if (!q) notFound();
  const session = await auth.api.getSession({ headers: await headers() });
  const admin = session?.user.role === 'admin';
  const topic = topicOf(q.topic);
  const url = `${getSiteUrl()}/ask/${q.slug}`;
  const person = { '@type': 'Person', name: 'Community member' };
  return (
    <>
      <SiteHeader />
      {q.answers.length > 0 && (
        <JsonLd build={() => ({
          '@context': 'https://schema.org',
          '@type': 'QAPage',
          mainEntity: {
            '@type': 'Question', name: q.title, text: q.details || q.title, answerCount: q.answers.length, datePublished: q.at.toISOString(), author: person,
            suggestedAnswer: q.answers.map((a) => ({ '@type': 'Answer', text: a.text, datePublished: a.at.toISOString(), url: `${url}#answer-${a.id}`, author: person })),
          },
        })} />
      )}
      <main className="flex-1 bg-background text-foreground">
        <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
          <nav aria-label="Breadcrumb" className="text-sm"><Link href="/ask" className="inline-flex min-h-11 items-center font-semibold text-[#1f4fd8] underline">Ask the community</Link> / <Link href={`/ask?topic=${topic.slug}`} className="inline-flex min-h-11 items-center font-semibold text-[#1f4fd8] underline">{topic.label}</Link></nav>
          <article className="mt-2 rounded-3xl border border-border bg-card p-5 sm:p-8">
            <h1 lang={langOf(q.title)} className="font-heading text-2xl leading-snug font-bold break-words sm:text-3xl">{q.title}</h1>
            <p className="mt-2 text-sm text-text-secondary">Asked by a community member, {showDate(q.at)}</p>
            {q.details && <p lang={langOf(q.details)} className="mt-4 text-[17px] leading-relaxed break-words whitespace-pre-line">{q.details}</p>}
            {admin && <div className="mt-3"><AskRemove kind="question" id={q.id} admin leaveTo="/ask" /></div>}
          </article>

          <h2 className="mt-8 font-heading text-xl font-semibold">{q.answers.length === 0 ? 'No answer yet' : q.answers.length === 1 ? '1 answer' : `${q.answers.length} answers`}</h2>
          {q.answers.length === 0 && <p className="mt-1 text-text-secondary">Do you know the answer? Please help below.</p>}
          <ul className="mt-3 flex flex-col gap-3">
            {q.answers.map((a) => (
              <li key={a.id} id={`answer-${a.id}`} data-testid="answer" className="scroll-mt-28 rounded-2xl border border-border border-l-4 border-l-[#0b6b3a] bg-card p-5">
                <p lang={langOf(a.text)} className="text-[17px] leading-relaxed break-words whitespace-pre-line">{a.text}</p>
                <p className="mt-3 text-sm text-text-secondary">A community member, {showDate(a.at)}</p>
                {admin && <AskRemove kind="answer" id={a.id} admin />}
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-start gap-2 rounded-2xl bg-[#fff3d1] p-4 text-sm text-[#4a3500]"><CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" /> <span>These are opinions of community members, not professional advice. Rules can change, so please check the official website too. Something wrong here? <Link href="/contact" className="font-semibold underline">Tell us</Link>.</span></p>

          <section aria-labelledby="answer-title" className="mt-8 rounded-3xl border border-border bg-card p-5 sm:p-8">
            <h2 id="answer-title" className="font-heading text-xl font-semibold">Can you help?</h2>
            {session ? <AnswerForm questionId={q.id} /> : (
              <p className="mt-2 text-text-secondary">Please <Link href={`/login?redirect=/ask/${q.slug}`} className="font-semibold text-[#1f4fd8] underline">log in</Link> or <Link href="/register" className="font-semibold text-[#1f4fd8] underline">create a free account</Link> to answer. Your name is not shown.</p>
            )}
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
