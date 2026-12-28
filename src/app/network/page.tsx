import { headers } from 'next/headers';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { auth } from '@/lib/auth';
import { canBrowse, listNetwork, myNetworkProfile, NETWORK_PAGE_SIZE } from '@/lib/network';
import { NETWORK_AREAS, NETWORK_HELP, NETWORK_INDUSTRIES } from '@/lib/network-options';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { NetworkRemove } from '@/components/network/admin-remove';
import { Pager } from '@/components/ui/pager';

export const metadata = pageMetadata({ title: 'Professional Network', description: 'Meet Malayalee professionals in Abu Dhabi. A free, members-only network where you choose what others see.', path: '/network' });

const BUTTON = 'inline-flex min-h-12 items-center justify-center rounded-xl px-6 font-semibold';
const PRIMARY = `${BUTTON} bg-[#0f766e] text-white hover:bg-[#115e59]`;
const list = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]).slice(0, 12);

export default async function NetworkPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = (list(sp.q)[0] ?? '').trim().slice(0, 60);
  const filter = { q, area: list(sp.area), industry: list(sp.industry), help: list(sp.help), page: Math.min(1000, Math.max(1, Math.floor(Number(sp.page)) || 1)) };
  const session = await auth.api.getSession({ headers: await headers() });
  const admin = session?.user.role === 'admin';
  const mine = session ? await myNetworkProfile(session.user.id) : null;
  // Nothing about other members is read unless this viewer may see it.
  const found = session && canBrowse(mine, admin) ? await listNetwork(filter) : null;
  const active = filter.area.length + filter.industry.length + filter.help.length;
  const group = (name: 'area' | 'industry' | 'help', title: string, items: readonly { key: string; label: string }[]) => (
    <fieldset className="mt-4">
      <legend className="font-semibold">{title}</legend>
      {items.map((i) => (
        <label key={i.key} className="flex min-h-11 items-center gap-2.5 text-[15px] lg:min-h-8">
          <input type="checkbox" name={name} value={i.key} defaultChecked={filter[name].includes(i.key)} className="size-5 accent-[#0f766e] lg:size-4" /> {i.label}
        </label>
      ))}
    </fieldset>
  );
  const asItems = (v: readonly string[]) => v.map((x) => ({ key: x, label: x }));
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-white text-[#0f172a]">
        <section className="relative overflow-hidden bg-[#e3f4ef]">
          {/* eslint-disable-next-line @next/next/no-img-element -- decoration, already small */}
          <img src="/network/skyline.jpg" alt="" className="absolute inset-y-0 right-0 h-full w-full object-cover opacity-20 md:w-auto md:opacity-100" />
          <div className="relative mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
            <h1 className="max-w-xl font-heading text-3xl font-bold sm:text-5xl">Professional Network</h1>
            <p className="mt-3 max-w-md text-lg text-[#334155]">Meet Malayalee professionals in Abu Dhabi.</p>
            {found && (
              <form action="/network" role="search" className="mt-5 flex max-w-lg flex-col gap-2 sm:flex-row">
                <input name="q" defaultValue={q} maxLength={60} aria-label="Search by name, skill or job title" placeholder="Search by skill or job title" className="min-h-12 w-full rounded-xl border border-[#cbd5e1] bg-white px-4" />
                <button className={PRIMARY}>Search</button>
              </form>
            )}
          </div>
        </section>
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {!found ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-[#e4e8f1] p-6 text-center sm:p-8">
              <h2 className="text-xl font-bold">
                {!session ? 'Members only, and free' : !mine ? 'Join to see other members' : mine.status === 'rejected' ? 'Your profile was not approved' : !mine.visible ? 'Your profile is hidden' : 'Your profile is waiting for approval'}
              </h2>
              <p className="mt-2 text-[#475569]">
                {mine?.approvedAt && !mine.visible ? 'Turn on "Show my profile to other members" to see the others.' : 'You can see other members after you create a profile, our team approves it, and you choose to show it. Your phone and email are never shown.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {session ? <Link href="/network/profile" className={PRIMARY}>{mine ? 'My profile' : 'Create profile'}</Link> : (
                  <>
                    <Link href="/login?redirect=/network/profile" className={PRIMARY}>Log in</Link>
                    <Link href="/register" className={`${BUTTON} border border-[#cbd5e1]`}>Create an account</Link>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-6 lg:flex-row">
              <div className="shrink-0 lg:w-60">
                <input type="checkbox" id="show-filters" className="peer sr-only" />
                <label htmlFor="show-filters" className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-[#cbd5e1] px-5 font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-[#0f766e] lg:hidden">Filters{active > 0 && ` (${active})`}</label>
                <form action="/network" className="hidden peer-checked:block lg:block">
                  {q && <input type="hidden" name="q" value={q} />}
                  {group('area', 'Area', asItems(NETWORK_AREAS))}
                  {group('industry', 'Industry', asItems(NETWORK_INDUSTRIES))}
                  {group('help', 'Available for', NETWORK_HELP)}
                  <button className={`${PRIMARY} mt-4 w-full`}>Show results</button>
                  {active > 0 && <Link href="/network" className="mt-2 flex min-h-11 items-center justify-center underline">Clear filters</Link>}
                </form>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[#475569]" role="status">{found.total} {found.total === 1 ? 'member' : 'members'}</p>
                {found.rows.length === 0 ? (
                  <p className="mt-3 rounded-2xl border border-[#e4e8f1] p-8 text-center font-semibold">No members found yet.</p>
                ) : (
                  <ul className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {found.rows.map((r) => (
                      <li key={r.id} data-testid="member-card" className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#e4e8f1] p-4 text-center">
                        {r.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element -- the member's own account photo
                          <img src={r.photo} alt="" referrerPolicy="no-referrer" className="size-24 rounded-full object-cover" />
                        ) : (
                          <span aria-hidden="true" className="flex size-24 items-center justify-center rounded-full bg-[#e3f4ef] text-3xl font-bold text-[#115e59]">{r.displayName.charAt(0).toUpperCase()}</span>
                        )}
                        <h2 className="mt-1 text-lg font-bold break-words">{r.displayName}</h2>
                        <p className="break-words">{r.jobTitle}</p>
                        <p className="flex items-center gap-1 text-sm text-[#475569]"><MapPin className="size-4" aria-hidden="true" /> {r.area}</p>
                        <p className="text-sm text-[#475569]">{r.industry} · {r.experience}</p>
                        {r.skills && <p className="text-sm break-words">{r.skills}</p>}
                        <div className="flex flex-wrap justify-center gap-1.5">
                          {r.lookingForWork && <span className="rounded-full bg-[#e3f5ea] px-3 py-1 text-xs font-semibold text-[#0b6b3a]">Looking for work</span>}
                          {r.hiring && <span className="rounded-full bg-[#e6eeff] px-3 py-1 text-xs font-semibold text-[#1f4fd8]">Hiring</span>}
                          {NETWORK_HELP.filter((h) => r[h.key]).map((h) => <span key={h.key} className={`rounded-full px-3 py-1 text-xs font-semibold ${h.tint}`}>{h.label}</span>)}
                        </div>
                        {admin && <NetworkRemove id={r.id} name={r.displayName} />}
                      </li>
                    ))}
                  </ul>
                )}
                <Pager page={filter.page} totalPages={Math.ceil(found.total / NETWORK_PAGE_SIZE)} href={`/network?${new URLSearchParams([...(q ? [['q', q]] : []), ...(['area', 'industry', 'help'] as const).flatMap((k) => filter[k].map((v) => [k, v]))])}`} />
              </div>
            </div>
          )}
          {session && (
            <div className="mt-8 flex flex-col items-start gap-3 rounded-2xl bg-[#e3f4ef] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="text-lg font-bold">Share your skills</p><p className="text-[#475569]">{mine ? 'Keep your profile up to date.' : 'Create a profile so members can find you.'}</p></div>
              <Link href="/network/profile" className={PRIMARY}>{mine ? 'Edit my profile' : 'Create profile'}</Link>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
