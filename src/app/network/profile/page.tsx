import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { myNetworkProfile, photoOf } from '@/lib/network';
import { NETWORK_HELP } from '@/lib/network-options';
import { NetworkTabs, skillList } from '@/components/network/bits';
import { ShareCard } from '@/components/network/share-card';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { NetworkProfileForm } from '@/components/network/profile-form';

export const metadata = pageMetadata({ title: 'My Professional Profile', description: 'Create or change your Professional Network profile.', path: '/network/profile', noindex: true });

export default async function NetworkProfilePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/login?redirect=/network/profile');
  const mine = await myNetworkProfile(session.user.id);
  const state = !mine ? null : mine.status === 'pending' ? 'Waiting for our check.' : mine.status === 'rejected' ? `Not approved. ${mine.note ?? 'Please change it and send it again.'}` : mine.visible ? 'Approved. Members can see it.' : 'Approved, but hidden.';
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-white text-[#0f172a]">
        <div className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="mb-4"><NetworkTabs current="My profile" /></div>
          <h1 className="font-heading text-3xl font-bold">Your professional profile</h1>
          <p className="mt-2 text-[#475569]">Optional. An admin approves it before members see it.</p>
          {state && <p role="status" className="mt-4 rounded-xl bg-[#e3f4ef] p-4 font-semibold">{state}</p>}
          {mine?.status === 'approved' && (
            <div className="mt-4"><ShareCard name={mine.displayName} job={mine.jobTitle} industry={mine.industry} area={mine.area} skills={skillList(mine.skills)} image={photoOf(mine, session.user.image ?? null)} /></div>
          )}
          <NetworkProfileForm
            saved={mine && {
              displayName: mine.displayName, jobTitle: mine.jobTitle, industry: mine.industry, area: mine.area, skills: mine.skills, experience: mine.experience,
              about: mine.about, work: mine.work, education: mine.education, languages: mine.languages, district: mine.district, whatsapp: mine.whatsapp ?? '',
              image: photoOf(mine, session.user.image ?? null), lookingForWork: mine.lookingForWork, hiring: mine.hiring, visible: mine.visible,
              ...(Object.fromEntries(NETWORK_HELP.map((h) => [h.key, mine[h.key]])) as Record<(typeof NETWORK_HELP)[number]['key'], boolean>),
            }}
            accountName={session.user.name ?? ''}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
