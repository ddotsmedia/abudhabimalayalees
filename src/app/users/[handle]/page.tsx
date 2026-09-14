import { notFound, redirect } from 'next/navigation';
import { TRPCError } from '@trpc/server';
import { getServerCaller } from '@/lib/trpc/server';

// Reserved segments that should NOT be caught by this dynamic route
// These are static routes at the root level that must be accessible directly
const RESERVED_SEGMENTS = new Set([
  'adm-blood-donation-camp',
  'adm-group-registration',
  'api',
  'admin',
  'account',
  'auth',
  'business-directory',
  'business-register',
  'business-settings',
  'categories',
  'classifieds',
  'complete-profile',
  'dashboard',
  'directory',
  'events',
  'gallery',
  'industries',
  'jobs',
  'leaderboard',
  'news',
  'notifications',
  'offline',
  'privacy-policy',
  'products',
  'profile',
  'reference',
  'search',
  'uploads',
]);

export default async function HandlePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;

  // Reject reserved segments - let static routes handle them
  if (RESERVED_SEGMENTS.has(handle.toLowerCase())) {
    return notFound();
  }

  const caller = await getServerCaller();
  const member = await caller.members.getByHandle({ handle }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });

  if (!member) notFound();
  redirect(`/directory/${member.id}`);
}
