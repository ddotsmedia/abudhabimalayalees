import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { isListed, myNetworkProfile, photoOf, viewsThisWeek } from '@/lib/network';
import { NETWORK_HELP } from '@/lib/network-options';
import { NetworkTabs, skillList } from '@/components/network/bits';
import { CvUpload } from '@/components/network/actions';
import { ShareCard } from '@/components/network/share-card';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { db } from '@/server/db';
import { admGroupRegistrations } from '@/server/db/schema';
import { findMembership } from '@/server/group-membership';
import { getBooleanSetting } from '@/lib/settings';
import { prefillFrom } from '@/lib/network-prefill';
import { NetworkProfileForm } from '@/components/network/profile-form';

export const metadata = pageMetadata({ title: 'My Professional Profile', description: 'Create or change your Professional Network profile.', path: '/network/profile', noindex: true });

export default async function NetworkProfilePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/login?redirect=/network/profile');
  const mine = await myNetworkProfile(session.user.id);
  const state = !mine ? null
    : mine.status === 'pending' ? 'Waiting for our check. Members cannot see your profile yet.'
    : mine.status === 'rejected' ? `Not approved. ${mine.note ?? 'Please change it and send it again.'}`
    : mine.changes ? 'Your changes are waiting for our check. Members still see your approved profile.'
    : `${mine.visible ? 'Approved. Members can see it.' : 'Approved, but hidden.'}${mine.note ? ` Your last change was not approved: ${mine.note}` : ''}`;
  const views = mine && isListed(mine) ? await viewsThisWeek(mine.id) : null;
  // The form shows what the member typed last, including what is still waiting.
  const latest = mine && { ...mine, ...mine.changes };
  const found = await findMembership(db, session.user.id);
  const member = found && found.status !== 'rejected' ? found : null;
  const [registration] = member && !mine ? await db.select().from(admGroupRegistrations).where(eq(admGroupRegistrations.id, member.id)).limit(1) : [];
  const prefill = registration ? prefillFrom(registration) : null;
  const membersOnly = !mine && !member && session.user.role !== 'admin' && (await getBooleanSetting('feature_flag:network_members_only', false));
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-white text-[#0f172a]">
        <div className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="mb-4"><NetworkTabs current="My profile" /></div>
          <h1 className="font-heading text-3xl font-bold">Your professional profile</h1>
          <p className="mt-2 text-[#475569]">Optional. An admin approves it before members see it.</p>
          {state && <p role="status" className="mt-4 rounded-xl bg-[#e3f4ef] p-4 font-semibold">{state}</p>}
          {views !== null && <p className="mt-3 font-semibold text-[#115e59]">{views} {views === 1 ? 'member' : 'members'} viewed your profile this week.</p>}
          {mine?.status === 'approved' && (
            <div className="mt-4"><ShareCard name={mine.displayName} job={mine.jobTitle} industry={mine.industry} area={mine.area} skills={skillList(mine.skills)} image={photoOf(mine, session.user.image ?? null)} /></div>
          )}
          {prefill && <p className="mt-4 rounded-xl bg-[#e6eeff] p-4 font-semibold text-[#1a43b8]">We filled some boxes from your group registration. Please check them before sending.</p>}
          {!mine && !member && !membersOnly && <p className="mt-4 text-[#475569]">Already in the group? <Link href="/my-details" className="font-semibold underline">Link your membership</Link> first and we fill this in for you.</p>}
          {membersOnly ? (
            <div className="mt-6 rounded-2xl border border-[#e4e8f1] p-6 text-center">
              <p className="font-semibold">The network is for registered group members.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link href="/adm-group-registration" className="inline-flex min-h-12 items-center rounded-xl bg-[#0f766e] px-6 font-semibold text-white">Join the group</Link>
                <Link href="/my-details" className="inline-flex min-h-12 items-center rounded-xl border border-[#cbd5e1] px-6 font-semibold">I already joined</Link>
              </div>
            </div>
          ) : (
          <NetworkProfileForm
            saved={latest && {
              displayName: latest.displayName, jobTitle: latest.jobTitle, industry: latest.industry, area: latest.area, skills: latest.skills, experience: latest.experience,
              about: latest.about, work: latest.work, education: latest.education, languages: latest.languages, district: latest.district, whatsapp: latest.whatsapp ?? '',
              image: photoOf(mine, session.user.image ?? null), showMemberBadge: latest.showMemberBadge, workStatus: latest.workStatus, lookingForWork: latest.lookingForWork, hiring: latest.hiring, visible: latest.visible, weeklyEmail: latest.weeklyEmail,
              ...(Object.fromEntries(NETWORK_HELP.map((h) => [h.key, latest[h.key]])) as Record<(typeof NETWORK_HELP)[number]['key'], boolean>),
            }}
            accountName={session.user.name ?? ''}
            prefill={prefill}
            member={!!member}
          />
          )}
          {mine && isListed(mine) && <CvUpload id={mine.id} has={!!mine.cv} />}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
