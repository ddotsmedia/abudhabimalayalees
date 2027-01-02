import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { canBrowse, isListed, myNetworkProfile } from '@/lib/network';

/** For pages that only members who may see others can open. */
export async function requireMember() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/network');
  const mine = await myNetworkProfile(session.user.id);
  if (!canBrowse(mine, session.user.role === 'admin')) redirect('/network');
  return { me: session.user.id, mine, writes: !!mine && isListed(mine) };
}
