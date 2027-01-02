import { headers } from 'next/headers';
import Link from 'next/link';
import { CalendarPlus, CircleAlert, Clock, ExternalLink } from 'lucide-react';
import { auth } from '@/lib/auth';
import { EVENT_STATE } from '@/lib/organisation-kinds';
import { pageMetadata } from '@/lib/page-metadata';
import { getServerCaller } from '@/lib/trpc/server';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { OrganisationForm } from '@/components/community/organisation-form';

export const metadata = pageMetadata({
  title: 'Register Your Organisation',
  description: 'Register your community organisation in Abu Dhabi for free, get your own page and post your events on Abudhabi Malayalees.',
  path: '/register-organisation',
});

const STEPS = [
  ['Register', 'Write about your organisation. It takes about three minutes.'],
  ['We check it', 'Our team reads the details, and may call you.'],
  ['Post your events', 'Your page goes online, and your events carry your name.'],
];
const RULES = [
  'It is free, and it stays free.',
  'Only register an organisation that you may speak for.',
  'Every event and every change is checked before people see it.',
  'Please do not ask for donations on your page or in your events.',
];
const DAY = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', day: 'numeric', month: 'short', year: 'numeric' });
const BUTTON = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-semibold';
const BOX = 'flex items-start gap-3 rounded-2xl border p-5';

export default async function RegisterOrganisationPage() {
  const signedIn = !!(await auth.api.getSession({ headers: await headers() }));
  const org = signedIn ? await (await getServerCaller()).organisations.mine() : null;
  const now = new Date();
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background text-foreground">
        <section className="bg-[#04042b] py-10 text-white sm:py-14">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
            <p lang="ml" className="font-semibold text-[#f2c14e]">സംഘടനകൾക്ക് സൗജന്യമായി രജിസ്റ്റർ ചെയ്യാം</p>
            <h1 className="mt-3 max-w-3xl font-heading text-3xl leading-tight font-bold sm:text-5xl">{org ? org.name : 'Register your organisation and post your events'}</h1>
            {!org && <p className="mt-4 max-w-2xl text-lg text-[#c9d0ec]">For associations, clubs, arts groups and charities of our community in Abu Dhabi.</p>}
          </div>
        </section>
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
          {org && (
            <div className="mb-10 flex flex-col gap-4">
              {org.status === 'pending' && <p role="status" className={`${BOX} border-[#f2c14e] bg-[#fff8e1] text-[#4a3500]`}><Clock className="mt-0.5 size-5 shrink-0" aria-hidden="true" /> <span><strong>We are checking your organisation.</strong> You get a notification when it is on the website. You can still correct the details below.</span></p>}
              {org.changes && <p role="status" className={`${BOX} border-[#f2c14e] bg-[#fff8e1] text-[#4a3500]`}><Clock className="mt-0.5 size-5 shrink-0" aria-hidden="true" /> <span><strong>We are checking your new details.</strong> Your page shows the old ones until then.</span></p>}
              {(org.status === 'rejected' || org.note) && <p role="status" className={`${BOX} border-[#e3a3a3] bg-[#fdecec] text-[#7a1414]`}><CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" /> <span><strong>{org.status === 'rejected' ? 'Your organisation is not on the website.' : 'Your last change was not approved.'}</strong> {org.note ?? 'Please contact us if you have a question.'} You can correct the details below and send them again.</span></p>}
              {org.status === 'approved' && (
                <>
                  <div className="flex flex-wrap gap-2">
                    <Link href="/events/new" className={`${BUTTON} bg-[#0b6b3a] text-white hover:bg-[#095730]`}><CalendarPlus className="size-5" aria-hidden="true" /> Post an event</Link>
                    <Link href={`/associations/${org.slug}`} className={`${BUTTON} border border-border bg-card`}><ExternalLink className="size-5" aria-hidden="true" /> See your page</Link>
                  </div>
                  <section aria-labelledby="my-events" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                    <h2 id="my-events" className="font-heading text-xl font-semibold">Your events</h2>
                    {org.events.length === 0 ? <p className="mt-2 text-text-secondary">You have not posted an event yet.</p> : (
                      <ul className="mt-3 divide-y divide-border">
                        {org.events.map((e) => (
                          <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                            <span className="min-w-0">{e.status === 'published' ? <Link href={`/events/${e.id}`} className="font-semibold break-words text-[#1f4fd8] underline">{e.title}</Link> : <span className="font-semibold break-words">{e.title}</span>}<span className="block text-sm text-text-secondary">{DAY.format(e.startDate)}</span></span>
                            <span className="rounded-full bg-muted px-3 py-1 text-sm font-medium">{e.status === 'published' && e.endDate < now ? 'Finished' : EVENT_STATE[e.status] ?? e.status}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </>
              )}
            </div>
          )}
          {!org && (
            <ol className="mb-10 grid gap-4 sm:grid-cols-3">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="rounded-2xl border border-border bg-card p-5">
                  <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-[#04042b] font-bold text-[#f2c14e]">{i + 1}</span>
                  <h2 className="mt-3 font-bold">{title}</h2>
                  <p className="mt-1 text-text-secondary">{text}</p>
                </li>
              ))}
            </ol>
          )}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <section aria-labelledby="organisation-form">
              <h2 id="organisation-form" className="font-heading text-2xl font-semibold">{org ? 'Your details' : 'Tell us about your organisation'}</h2>
              <div className="mt-4">
                {signedIn ? <OrganisationForm key={org?.updatedAt.getTime() ?? 0} current={org ? { ...org, ...org.changes } : null} approved={org?.status === 'approved'} /> : (
                  <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
                    <p className="text-lg">First log in or create a free account. You use it to post your events and to change your details.</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <Link href="/login?redirect=/register-organisation" className={`${BUTTON} bg-[#1f4fd8] text-white hover:bg-[#1a43b8]`}>Log in</Link>
                      <Link href="/register" className={`${BUTTON} border border-border`}>Create an account</Link>
                    </div>
                    <p className="mt-4 text-sm text-text-secondary">After you create the account, open this page again from the menu: My organisation.</p>
                  </div>
                )}
              </div>
            </section>
            <aside className="rounded-2xl border border-[#f2c14e] bg-[#fff8e1] p-6 text-[#4a3500]">
              <h2 className="text-lg font-bold">Good to know</h2>
              <ul className="mt-3 flex list-disc flex-col gap-2.5 pl-5">{RULES.map((r) => <li key={r}>{r}</li>)}</ul>
            </aside>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
