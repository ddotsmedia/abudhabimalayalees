import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/server/db';
import { networkProfiles } from '@/server/db/schema';
import { blockedWith, canBrowse, isListed, myNetworkProfile } from '@/lib/network';
import { readPrivateFile } from '@/lib/private-storage';

export const dynamic = 'force-dynamic';
const none = () => new Response('Not found', { status: 404 });

// A member's photo: for the member, admins, and members who may see that profile. Never a public address.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user || !/^[0-9a-f-]{36}$/i.test(id)) return none();
  const [row] = await db.select().from(networkProfiles).where(eq(networkProfiles.id, id)).limit(1);
  if (!row) return none();
  // A photo still waiting for approval is for its owner and admins only.
  const pending = new URL(request.url).searchParams.has('pending');
  const ref = pending ? row.changes?.photo : row.photo;
  if (!ref) return none();
  const insider = row.userId === session.user.id || session.user.role === 'admin';
  if (!insider && (pending || !(isListed(row) && canBrowse(await myNetworkProfile(session.user.id), false) && !(await blockedWith(session.user.id)).includes(row.userId)))) return none();
  const file = await readPrivateFile(ref);
  if (!file) return none();
  return new Response(new Uint8Array(file.data), { headers: { 'Content-Type': file.type.mime, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}
