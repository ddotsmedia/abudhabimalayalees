import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { MessageCircleQuestion, MessagesSquare, Search } from 'lucide-react';
import { auth } from '@/lib/auth';
import { listQuestions, myAsks } from '@/lib/ask';
import { ASK_TOPICS, langOf, topicOf } from '@/lib/ask-topics';
import { pageMetadata } from '@/lib/page-metadata';
import { showDate } from '@/lib/show-date';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { AskRemove } from '@/components/community/ask-form';
import { Pager } from '@/components/ui/pager';

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const sp = await searchParams;
  return pageMetadata({
    title: 'Ask the Community',
    description: 'Ask about life in Abu Dhabi in Malayalam or English: visas, housing, jobs, schools, health and travel. Members answer, and our team checks everything first.',
    path: '/ask',
    noindex: !!(one(sp.q) || one(sp.topic) || one(sp.open)),
  });
}

const STATE = { approved: ['On the website', 'bg-[#e3f5ea] text-[#0b6b3a]'], pending: ['Waiting for our check', 'bg-[#fff0dc] text-[#8a4b00]'], rejected: ['Not on the website', 'bg-[#fdecec] text-[#7a1414]'] } as const;
const CHIP = 'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap';
const ON = 'border-[#1f4fd8] bg-[#e6eeff] text-[#1f4fd8]';
const OFF = 'border-border bg-card hover:border-[#1f4fd8]';

export default async function AskPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 80);
  const topic = ASK_TOPICS.find((t) => t.slug === one(sp.topic))?.slug;
  const open = one(sp.open) === '1';
  const page = Math.min(1000, Math.max(1, Math.floor(Number(one(sp.page))) || 1));
  const session = await auth.api.getSession({ headers: await headers() });
  const [list, mine] = await Promise.all([listQuestions({ topic, q, open, page }), session ? myAsks(session.user.id) : []]);
  const href = (patch: { topic?: string; open?: boolean }) => {
    const n = new URLSearchParams();
    const t = 'topic' in patch ? patch.topic : topic;
    if (t) n.set('topic', t);
    if ('open' in patch ? patch.open : open) n.set('open', '1');
    if (q) n.set('q', q);
    return `/ask${n.size ? `?${n}` : ''}`;
  };
  const filtered = !!(topic || q || open);
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background text-foreground">
        <section className="bg-[#04042b] py-10 text-white sm:py-14">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
            <p lang="ml" className="font-semibold text-[#f2c14e]">ചോദിക്കൂ, നമ്മുടെ കൂട്ടായ്മ ഉത്തരം പറയും</p>
            <h1 className="mt-3 font-heading text-3xl leading-tight font-bold sm:text-5xl">Ask the community</h1>
            <p className="mt-4 max-w-2xl text-lg text-[#c9d0ec]">Ask about life in Abu Dhabi, in Malayalam or English. It is free, and your name is never shown.</p>
            <Link href="/ask/new" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#f2b33d] px-6 font-semibold text-[#1a1300] hover:bg-[#f2c14e]"><MessageCircleQuestion className="size-5" aria-hidden="true" /> Ask a question</Link>
          </div>
        </section>
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
          <form action="/ask" role="search" className="flex gap-2">
            {topic && <input type="hidden" name="topic" value={topic} />}
            {open && <input type="hidden" name="open" value="1" />}
            <input type="search" name="q" defaultValue={q} aria-label="Search the questions" placeholder="Search the questions" className="h-12 min-w-0 flex-1 rounded-xl border border-border bg-card px-4 text-base" />
            <button type="submit" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#1f4fd8] px-5 font-semibold text-white hover:bg-[#1a43b8]"><Search className="size-5" aria-hidden="true" /><span className="max-sm:sr-only">Search</span></button>
          </form>
          <nav aria-label="Topics" className="mt-4 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible">
            <Link href={href({ topic: undefined })} aria-current={!topic ? 'true' : undefined} className={`${CHIP} ${!topic ? ON : OFF}`}>All topics</Link>
            {ASK_TOPICS.map((t) => <Link key={t.slug} href={href({ topic: t.slug })} aria-current={topic === t.slug ? 'true' : undefined} className={`${CHIP} ${topic === t.slug ? ON : OFF}`}>{t.label}</Link>)}
          </nav>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-2xl font-semibold">{q ? `Results for "${q}"` : topic ? topicOf(topic).label : 'Latest questions'}</h2>
            <Link href={href({ open: !open })} aria-current={open ? 'true' : undefined} className={`${CHIP} ${open ? ON : OFF}`}>Needs an answer</Link>
          </div>
          {list.rows.length === 0 ? (
            <div className="mt-4 rounded-3xl border border-border bg-card p-8 text-center">
              <MessagesSquare className="mx-auto size-10 text-[#1f4fd8]" strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-3 text-lg font-semibold">{filtered ? 'No question found.' : 'No questions yet. Be the first to ask.'}</p>
              <p className="mt-1 text-text-secondary">{filtered ? <>Try other words, or <Link href="/ask" className="font-semibold text-[#1f4fd8] underline">see all questions</Link>.</> : 'Our team checks each question, then the community can answer.'}</p>
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {list.rows.map((r) => (
                <li key={r.slug} data-testid="question" className="relative flex items-start gap-4 rounded-2xl border border-border bg-card p-4 hover:border-[#1f4fd8] sm:p-5">
                  <span className={`grid size-14 shrink-0 place-content-center rounded-xl text-center ${r.answers ? 'bg-[#e3f5ea] text-[#0b6b3a]' : 'bg-[#fff0dc] text-[#8a4b00]'}`}><b className="text-lg leading-none">{r.answers}</b><span className="text-[11px] font-medium">{r.answers === 1 ? 'answer' : 'answers'}</span></span>
                  <div className="min-w-0">
                    <h3 lang={langOf(r.title)} className="text-lg leading-snug font-bold break-words"><Link href={`/ask/${r.slug}`} className="after:absolute after:inset-0">{r.title}</Link></h3>
                    <p className="mt-1 text-sm text-text-secondary">{topicOf(r.topic).label}, {showDate(r.at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pager page={page} totalPages={list.pages} href={href({})} />

          {mine.length > 0 && (
            <section id="mine" aria-labelledby="mine-title" className="mt-10 scroll-mt-28 rounded-3xl border border-border bg-card p-5 sm:p-6">
              <h2 id="mine-title" className="font-heading text-xl font-semibold">My questions and answers</h2>
              <p className="mt-1 text-sm text-text-secondary">Only you see this list.</p>
              <ul className="mt-3 divide-y divide-border">
                {mine.map((m) => {
                  const [label, tint] = STATE[m.status as keyof typeof STATE] ?? STATE.pending;
                  return (
                    <li key={m.kind + m.id} data-testid="my-ask" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                      <div className="min-w-0 flex-1 basis-64">
                        <p className="text-sm text-text-secondary">{m.kind === 'question' ? 'Question' : 'Answer to'}, {showDate(m.at)}</p>
                        <p lang={langOf(m.title)} className="font-semibold break-words">{m.status === 'approved' ? <Link href={`/ask/${m.slug}`} className="text-[#1f4fd8] underline">{m.title}</Link> : m.title}</p>
                        {m.status === 'rejected' && m.note && <p className="mt-1 text-sm">Note from our team: {m.note}</p>}
                      </div>
                      <span className={`rounded-full px-3 py-1 text-sm font-medium ${tint}`}>{label}</span>
                      <AskRemove kind={m.kind} id={m.id} />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <aside className="mt-10 rounded-3xl bg-[#e6eeff] p-6 text-[#14276b]">
            <h2 className="text-lg font-bold">Good to know</h2>
            <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5">
              <li>Answers are opinions of community members, not professional advice. For rules, check the official website or our <Link href="/info" className="font-semibold underline">Info Hub</Link>.</li>
              <li>Our team reads every question and answer before it is shown.</li>
              <li>No names, phone numbers, insults, politics, or offers for money.</li>
              <li>In an emergency call 999 (police) or 998 (ambulance).</li>
            </ul>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
