import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { TimelineVisual } from '@/components/profile/timeline-visual';

// Profile Enhancement Phase 2.5 task 4 — the "View Full Timeline" link
// presupposes a dedicated full-timeline page, which didn't exist; built
// as the minimal prerequisite, same "brief presupposes a feature that
// doesn't exist yet" pattern as SEO Phase 7.2's own /qa page (modeled
// directly on that page's back-link + h1 shape). Same `restricted` gate
// as every other section on the parent /directory/[id] page — a
// private/members-only profile's timeline isn't reachable by guessing
// this URL either.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const caller = await getServerCaller();
  const member = await caller.members.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && (err.code === 'NOT_FOUND' || err.code === 'BAD_REQUEST')) return null;
    throw err;
  });
  if (!member) return { title: 'Profile not found | Abudhabi Malayalees' };
  return { title: `${member.name}'s Timeline | Abudhabi Malayalees` };
}

export default async function MemberTimelinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const caller = await getServerCaller();

  const member = await caller.members.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && (err.code === 'NOT_FOUND' || err.code === 'BAD_REQUEST')) return null;
    throw err;
  });
  if (!member) notFound();
  if (member.restricted) notFound();

  const entries = await caller.profile.getTimeline({ memberId: id });

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
          <Link href={`/directory/${id}`} className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to {member.name}
          </Link>
          <h1 className="mt-4 font-heading text-2xl font-semibold text-foreground sm:text-3xl">{member.name}&apos;s Timeline</h1>

          <div className="mt-8">
            <TimelineVisual entries={entries} />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
