import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { AchievementsTimeline } from '@/components/profile/achievements-timeline';

// Engagement Phase 5, re-prompted — Feature 3's own full-timeline page,
// same "brief presupposes a dedicated page" precedent as
// /directory/[id]/timeline (Profile Enhancement Phase 2.5 task 4).
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const caller = await getServerCaller();
  const member = await caller.members.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && (err.code === 'NOT_FOUND' || err.code === 'BAD_REQUEST')) return null;
    throw err;
  });
  if (!member) return { title: 'Profile not found | Abudhabi Malayalees' };
  return { title: `${member.name}'s Achievements | Abudhabi Malayalees` };
}

export default async function MemberAchievementsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const caller = await getServerCaller();

  const member = await caller.members.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && (err.code === 'NOT_FOUND' || err.code === 'BAD_REQUEST')) return null;
    throw err;
  });
  if (!member) notFound();
  if (member.restricted) notFound();

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <Link href={`/directory/${id}`} className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to {member.name}
          </Link>
          <h1 className="mt-4 font-heading text-2xl font-semibold text-foreground sm:text-3xl">{member.name}&apos;s Achievements</h1>

          <div className="mt-8">
            <AchievementsTimeline memberId={id} memberName={member.name} />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
