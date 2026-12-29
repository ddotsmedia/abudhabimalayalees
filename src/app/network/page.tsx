import { headers } from 'next/headers';
import Link from 'next/link';
import { BadgeCheck, Briefcase, Car, Cpu, GraduationCap, HardHat, HeartPulse, Home, Landmark, LayoutGrid, MapPin, Megaphone, Palette, PiggyBank, Scale, ShoppingBag, Truck, Users, UtensilsCrossed, Wrench, Building2, Fuel, Hotel, type LucideIcon } from 'lucide-react';
import { auth } from '@/lib/auth';
import { blockedWith, canBrowse, FILTER_KEYS, isListed, suggestedFor, listNetwork, myConnections, myNetworkProfile, networkCounts, NETWORK_PAGE_SIZE } from '@/lib/network';
import { db } from '@/server/db';
import { networkSaves } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { Avatar, NetworkTabs, skillList } from '@/components/network/bits';
import { SaveButton } from '@/components/network/actions';
import { coverOf, NETWORK_AREAS, NETWORK_DISTRICTS, NETWORK_EXPERIENCE, NETWORK_HELP, NETWORK_INDUSTRIES, NETWORK_LANGUAGES } from '@/lib/network-options';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { Pager } from '@/components/ui/pager';

export const metadata = pageMetadata({ title: 'Professional Network', description: 'Meet Malayalee professionals in Abu Dhabi. A free, members-only network where you choose what others see.', path: '/network' });

const BUTTON = 'inline-flex min-h-12 items-center justify-center rounded-xl px-6 font-semibold';
const PRIMARY = `${BUTTON} bg-[#0f766e] text-white hover:bg-[#115e59]`;
const ICON: Record<(typeof NETWORK_INDUSTRIES)[number], LucideIcon> = { 'Finance & Accounting': PiggyBank, 'Banking & Insurance': Landmark, 'Engineering & Construction': HardHat, 'Oil, Gas & Energy': Fuel, Healthcare: HeartPulse, 'IT & Technology': Cpu, Education: GraduationCap, 'Sales & Marketing': Megaphone, Retail: ShoppingBag, 'HR & Admin': Users, Legal: Scale, 'Logistics & Shipping': Truck, 'Real Estate': Building2, 'Media & Design': Palette, Government: BadgeCheck, Hospitality: Hotel, 'Food & Catering': UtensilsCrossed, 'Skilled Trades': Wrench, 'Driving & Transport': Car, 'Home-based Business': Home, Other: Briefcase };
const STATUS = [{ key: 'looking', label: 'Looking for work' }, { key: 'hiring', label: 'Hiring' }];
const list = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]).slice(0, 12);

export default async function NetworkPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = (list(sp.q)[0] ?? '').trim().slice(0, 60);
  const page = Math.min(1000, Math.max(1, Math.floor(Number(sp.page)) || 1));
  const saved = list(sp.saved)[0] === '1';
  const values = Object.fromEntries(FILTER_KEYS.map((k) => [k, list(sp[k])])) as Record<(typeof FILTER_KEYS)[number], string[]>;
  const session = await auth.api.getSession({ headers: await headers() });
  const admin = session?.user.role === 'admin';
  const mine = session ? await myNetworkProfile(session.user.id) : null;
  // Nothing about other members is read unless this viewer may see it.
  const open = !!session && canBrowse(mine, admin);
  const [found, counts, kept, links] = open
    ? await Promise.all([
        listNetwork({ q, page, ...values, savedBy: saved ? session.user.id : undefined, viewer: session.user.id }),
        networkCounts(),
        db.select({ id: networkSaves.profileId }).from(networkSaves).where(eq(networkSaves.userId, session.user.id)),
        myConnections(session.user.id),
      ])
    : [null, null, [], []];
  const active = FILTER_KEYS.reduce((n, k) => n + values[k].length, 0);
  const suggested = open && mine && isListed(mine) && !saved && !q && !active && page === 1 ? await suggestedFor(mine, await blockedWith(mine.userId)) : [];
  const savedIds = new Set(kept.map((k) => k.id));
  const waiting = links.filter((l) => !l.sent && l.status === 'pending').length;
  const group = (name: (typeof FILTER_KEYS)[number], title: string, items: readonly { key: string; label: string }[]) => (
    <details className="mt-2 border-b border-[#e4e8f1] pb-2" open={values[name].length > 0 || name === 'help'}>
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{title}{values[name].length > 0 && ` (${values[name].length})`}</summary>
      <fieldset>
        <legend className="sr-only">{title}</legend>
        {items.map((i) => (
          <label key={i.key} className="flex min-h-11 items-center gap-2.5 text-[15px] lg:min-h-8">
            <input type="checkbox" name={name} value={i.key} defaultChecked={values[name].includes(i.key)} className="size-5 accent-[#0f766e] lg:size-4" /> {i.label}
          </label>
        ))}
      </fieldset>
    </details>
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
                {mine?.approvedAt && !mine.visible ? 'Turn on "Show my profile to other members" to see the others.' : 'You can see other members after you create a profile, our team approves it, and you choose to show it. Your email is never shown, and your number only to members you connect with.'}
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
            <>
            <NetworkTabs current={saved ? 'Saved' : 'Members'} waiting={waiting} />
            {!saved && counts && counts.members > 0 && (
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                {([[counts.members, counts.members === 1 ? 'member' : 'members', '/network'], [counts.hiring, 'hiring', '/network?status=hiring'], [counts.looking, 'looking for work', '/network?status=looking']] as const).map(([n, label, href]) => (
                  <div key={label} className="relative rounded-2xl bg-[#e3f4ef] p-3 focus-within:ring-2 focus-within:ring-[#0f766e]"><dd className="text-2xl font-bold text-[#115e59]">{n}</dd><dt className="text-sm text-[#334155]"><Link href={href} className="underline after:absolute after:inset-0">{label}</Link></dt></div>
                ))}
              </dl>
            )}
            {suggested.length > 0 && (
              <section className="mt-4">
                <h2 className="text-lg font-bold">Suggested for you</h2>
                <ul className="mt-2 flex gap-3 overflow-x-auto pb-2">
                  {suggested.map((r) => (
                    <li key={r.id} data-testid="suggestion" className="w-44 shrink-0">
                      <Link href={`/network/${r.id}`} className="flex h-full flex-col items-center gap-1 rounded-2xl border border-[#e4e8f1] p-3 text-center">
                        <Avatar image={r.image} name={r.displayName} size="size-16 text-2xl" />
                        <span className="font-bold break-words">{r.displayName}</span>
                        <span className="text-sm break-words text-[#475569]">{r.jobTitle}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {!saved && (
              <nav aria-label="Lines of work" className="mt-4 flex gap-2 overflow-x-auto pb-2">
                {[null, ...NETWORK_INDUSTRIES].map((i) => {
                  const Icon = i ? ICON[i] : LayoutGrid;
                  const on = i ? values.industry.includes(i) : values.industry.length === 0;
                  return (
                    <Link key={i ?? 'all'} href={i ? `/network?industry=${encodeURIComponent(i)}` : '/network'} aria-current={on ? 'true' : undefined} className={`flex min-h-20 w-28 shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 text-center text-xs font-semibold ${on ? 'border-[#0f766e] bg-[#e3f4ef]' : 'border-[#e4e8f1]'}`}>
                      <Icon className="size-6 text-[#0f766e]" aria-hidden="true" /> {i ?? 'All'}
                    </Link>
                  );
                })}
              </nav>
            )}
            <div className="mt-4 flex flex-col gap-6 lg:flex-row">
              <div className="shrink-0 lg:w-60">
                <input type="checkbox" id="show-filters" className="peer sr-only" />
                <label htmlFor="show-filters" className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-[#cbd5e1] px-5 font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-[#0f766e] lg:hidden">Filters{active > 0 && ` (${active})`}</label>
                <form action="/network" className="hidden peer-checked:block lg:block">
                  {q && <input type="hidden" name="q" value={q} />}
                  {saved && <input type="hidden" name="saved" value="1" />}
                  {group('help', 'Available for', NETWORK_HELP)}
                  {group('status', 'Work', STATUS)}
                  {group('industry', 'Industry', asItems(NETWORK_INDUSTRIES))}
                  {group('area', 'Area', asItems(NETWORK_AREAS))}
                  {group('experience', 'Experience', asItems(NETWORK_EXPERIENCE))}
                  {group('language', 'Language', asItems(NETWORK_LANGUAGES))}
                  {group('district', 'Kerala district', asItems(NETWORK_DISTRICTS))}
                  <button className={`${PRIMARY} mt-4 w-full`}>Show results</button>
                  {active > 0 && <Link href="/network" className="mt-2 flex min-h-11 items-center justify-center underline">Clear filters</Link>}
                </form>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[#475569]" role="status">{found.total} {found.total === 1 ? 'member' : 'members'}</p>
                {found.rows.length === 0 ? (
                  <p className="mt-3 rounded-2xl border border-[#e4e8f1] p-8 text-center font-semibold">{saved && !q && !active ? 'No saved profiles yet.' : 'No members found yet.'}</p>
                ) : (
                  <ul className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {found.rows.map((r) => (
                      <li key={r.id} data-testid="member-card" className="relative flex flex-col overflow-hidden rounded-2xl border border-[#e4e8f1] text-center shadow-sm">
                        <div aria-hidden="true" className="h-20" style={{ background: coverOf(r.industry) }} />
                        {r.lookingForWork && <span className="absolute top-3 left-0 rounded-r-full bg-white px-3 py-1 text-xs font-bold text-[#0b6b3a]">Open to work</span>}
                        {r.hiring && <span className="absolute top-3 right-0 rounded-l-full bg-white px-3 py-1 text-xs font-bold text-[#1f4fd8]">Hiring</span>}
                        <div className="-mt-14 flex flex-1 flex-col items-center gap-1.5 p-4 pt-0">
                          <Avatar image={r.image} name={r.displayName} size="size-28 text-4xl" />
                          <h2 className="text-lg font-bold break-words"><Link href={`/network/${r.id}`} className="underline-offset-4 hover:underline">{r.displayName}</Link></h2>
                          <p className="break-words">{r.jobTitle}</p>
                          {r.member && <p className="flex items-center gap-1 text-sm font-semibold text-[#0b6b3a]"><BadgeCheck className="size-4" aria-hidden="true" /> Registered member</p>}
                          <p className="flex items-center gap-1 text-sm text-[#475569]"><MapPin className="size-4" aria-hidden="true" /> {r.area}</p>
                          <p className="text-sm text-[#475569]">{r.industry} · {r.experience}</p>
                          <div className="flex flex-wrap justify-center gap-1.5">
                            {skillList(r.skills).slice(0, 4).map((t, i) => <span key={i} className="rounded-md bg-[#f1f5f9] px-2 py-1 text-xs font-medium break-all">{t}</span>)}
                          </div>
                          <div className="flex flex-wrap justify-center gap-1.5">
                            {NETWORK_HELP.filter((h) => r[h.key]).map((h) => <span key={h.key} className={`rounded-full px-3 py-1 text-xs font-semibold ${h.tint}`}>{h.label}</span>)}
                          </div>
                          <div className="mt-auto flex flex-wrap justify-center gap-2 pt-3">
                            <Link href={`/network/${r.id}`} aria-label={`View profile: ${r.displayName}`} className="inline-flex min-h-11 items-center rounded-xl bg-[#0f766e] px-4 text-sm font-semibold text-white hover:bg-[#115e59]">View profile</Link>
                            <SaveButton id={r.id} saved={savedIds.has(r.id)} name={r.displayName} />
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <Pager page={page} totalPages={Math.ceil(found.total / NETWORK_PAGE_SIZE)} href={`/network?${new URLSearchParams([...(q ? [['q', q]] : []), ...(saved ? [['saved', '1']] : []), ...FILTER_KEYS.flatMap((k) => values[k].map((v) => [k, v]))])}`} />
              </div>
            </div>
            </>
          )}
          {open && (
            <a href={`https://wa.me/?text=${encodeURIComponent('Join the free Malayalee Professional Network in Abu Dhabi: https://abudhabimalayalees.com/network')}`} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex min-h-12 items-center rounded-xl bg-[#0b6b3a] px-6 font-semibold text-white">Invite a colleague on WhatsApp</a>
          )}
          {session && found && (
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
