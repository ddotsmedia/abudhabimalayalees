import { notFound, redirect } from 'next/navigation';
import { TRPCError } from '@trpc/server';
import { getServerCaller } from '@/lib/trpc/server';

// Registration Phase 2.4 — the short public URL for a member's profile
// (/[handle]). A dynamic segment at the app root only ever matches a
// path that no static route already claims — Next.js always resolves a
// literal folder (/directory, /profile, /admin, ...) over a dynamic one
// at the same depth, so this can never shadow an existing page. Claiming
// one of those names as a handle is separately blocked server-side (see
// src/lib/handle.ts's RESERVED_HANDLES) so a member never ends up with a
// handle Next's own routing would make permanently unreachable anyway.
// Resolves via getByHandle then redirects to the canonical
// /directory/[id] page rather than duplicating its markup — this route
// is a short alias into that page, not a second detail-page
// implementation. getByHandle itself 404s for both a nonexistent handle
// and a private/members-only-to-this-viewer one (see BLOCKERS.md).
export default async function HandlePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;

  const caller = await getServerCaller();
  const member = await caller.members.getByHandle({ handle }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });

  if (!member) notFound();
  redirect(`/directory/${member.id}`);
}
