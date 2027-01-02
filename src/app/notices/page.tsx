import { headers } from 'next/headers';
import Link from 'next/link';
import { Megaphone } from 'lucide-react';
import { auth } from '@/lib/auth';
import { listNotices, myNotices } from '@/lib/notices';
import { NOTICE_KINDS, noticeKind } from '@/lib/notice-kinds';
import { langOf } from '@/lib/ask-topics';
import { pageMetadata } from '@/lib/page-metadata';
import { showDate } from '@/lib/show-date';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { NoticeRemove } from '@/components/community/notice-form';
import { Pager } from '@/components/ui/pager';

export const metadata = pageMetadata({ title: 'Community Notices', description: 'Announcements, condolences, lost and found and service requests from the Malayalee community in Abu Dhabi. Each one is checked before it is shown.', path: '/notices' });

const STATE = { approved: ['On the website', 'bg-[#e3f5ea] text-[#0b6b3a]'], pending: ['Waiting for our check', 'bg-[#fff0dc] text-[#8a4b00]'], rejected: ['Not on the website', 'bg-[#fdecec] text-[#7a1414]'] } as const;
const CHIP = 'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap';
const ON = 'border-[#1f4fd8] bg-[#e6eeff] text-[#1f4fd8]';
const OFF = 'border-border bg-card hover:border-[#1f4fd8]';

export default async function NoticesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const kind = NOTICE_KINDS.find((k) => k.slug === sp.type)?.slug;
  const page = Math.min(1000, Math.max(1, Math.floor(Number(sp.page)) || 1));
  const session = await auth.api.getSession({ headers: await headers() });
  const admin = session?.user.role === 'admin';
  const [list, mine] = await Promise.all([listNotices({ kind, page }), session ? myNotices(session.user.id) : []]);
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background text-foreground">
        <section className="bg-[#04042b] py-10 text-white sm:py-14">
          <div className="mx-auto w-full max-w-4xl px-4 sm:px-6">
            <p lang="ml" className="font-semibold text-[#f2c14e]">കൂട്ടായ്മയുടെ അറിയിപ്പുകൾ</p>
            <h1 className="mt-3 font-heading text-3xl leading-tight font-bold sm:text-5xl">Community notices</h1>
            <p className="mt-4 max-w-2xl text-lg text-[#c9d0ec]">Announcements, condolences, things lost or found, and services people need. Free, and checked by our team first.</p>
            <Link href="/notices/new" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#f2b33d] px-6 font-semibold text-[#1a1300] hover:bg-[#f2c14e]"><Megaphone className="size-5" aria-hidden="true" /> Send a notice</Link>
          </div>
        </section>
        <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
          <nav aria-label="Types of notice" className="flex flex-wrap gap-2">
            <Link href="/notices" aria-current={!kind ? 'true' : undefined} className={`${CHIP} ${!kind ? ON : OFF}`}>All</Link>
            {NOTICE_KINDS.map((k) => <Link key={k.slug} href={`/notices?type=${k.slug}`} aria-current={kind === k.slug ? 'true' : undefined} className={`${CHIP} ${kind === k.slug ? ON : OFF}`}>{k.many}</Link>)}
          </nav>
          {list.rows.length === 0 ? (
            <p className="mt-6 rounded-3xl border border-border bg-card p-8 text-center text-lg font-semibold">No notices here yet.</p>
          ) : (
            <ul className="mt-6 flex flex-col gap-3">
              {list.rows.map((r) => {
                const k = noticeKind(r.kind);
                return (
                  <li key={r.id} data-testid="notice" className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                    <p className="flex flex-wrap items-center gap-2 text-sm text-text-secondary"><span className={`rounded-full px-3 py-1 font-medium ${k.tint}`}>{k.label}</span>{showDate(r.at)}</p>
                    <h2 lang={langOf(r.title)} className="mt-2 text-lg leading-snug font-bold break-words">{r.title}</h2>
                    <p lang={langOf(r.details)} className="mt-1 break-words whitespace-pre-line">{r.details}</p>
                    {admin && <NoticeRemove id={r.id} admin />}
                  </li>
                );
              })}
            </ul>
          )}
          <Pager page={page} totalPages={list.pages} href={kind ? `/notices?type=${kind}` : '/notices'} />

          {mine.length > 0 && (
            <section id="mine" aria-labelledby="mine-title" className="mt-10 scroll-mt-28 rounded-3xl border border-border bg-card p-5 sm:p-6">
              <h2 id="mine-title" className="font-heading text-xl font-semibold">My notices</h2>
              <p className="mt-1 text-sm text-text-secondary">Only you see this list.</p>
              <ul className="mt-3 divide-y divide-border">
                {mine.map((m) => {
                  const [label, tint] = STATE[m.status as keyof typeof STATE] ?? STATE.pending;
                  return (
                    <li key={m.id} data-testid="my-notice" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                      <div className="min-w-0 flex-1 basis-64">
                        <p className="text-sm text-text-secondary">{showDate(m.at)}</p>
                        <p lang={langOf(m.title)} className="font-semibold break-words">{m.title}</p>
                        {m.status === 'rejected' && m.note && <p className="mt-1 text-sm">Note from our team: {m.note}</p>}
                      </div>
                      <span className={`rounded-full px-3 py-1 text-sm font-medium ${tint}`}>{label}</span>
                      <NoticeRemove id={m.id} />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <aside className="mt-10 rounded-3xl bg-[#e6eeff] p-6 text-[#14276b]">
            <h2 className="text-lg font-bold">Found something, or is it yours?</h2>
            <p className="mt-2">Tell our team and we will help you reach the person.</p>
            <a href="tel:+971558984588" className="mt-3 inline-flex min-h-12 items-center rounded-xl bg-[#1f4fd8] px-6 font-semibold text-white">Call our team</a>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
