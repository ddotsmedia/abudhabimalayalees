import { and, eq, or } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/server/db';
import { jobApplications, jobs, networkConnections as c, networkProfiles } from '@/server/db/schema';
import { blockedWith, isListed } from '@/lib/network';
import { readPrivateFile } from '@/lib/private-storage';

export const dynamic = 'force-dynamic';
const none = () => new Response('Not found', { status: 404 });

// A member's CV: for the member, accepted connections, and the poster of a job they applied to. Never a public address.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user || !/^[0-9a-f-]{36}$/i.test(id)) return none();
  const me = session.user.id;
  const [row] = await db.select().from(networkProfiles).where(eq(networkProfiles.id, id)).limit(1);
  if (!row?.cv) return none();
  // Applying sends the CV to that job's poster.
  const [applied] = row.userId === me || !row.approvedAt || row.status === 'rejected' ? [] : await db.select({ id: jobApplications.id }).from(jobApplications).innerJoin(jobs, eq(jobs.id, jobApplications.jobId)).where(and(eq(jobApplications.userId, row.userId), eq(jobs.posterId, me))).limit(1);
  if (row.userId !== me && !applied) {
    if (!isListed(row) || (await blockedWith(me)).includes(row.userId)) return none();
    const [joined] = await db.select({ id: c.id }).from(c).where(and(eq(c.status, 'accepted'), or(and(eq(c.fromUserId, me), eq(c.toUserId, row.userId)), and(eq(c.fromUserId, row.userId), eq(c.toUserId, me))))).limit(1);
    if (!joined) return none();
  }
  const file = await readPrivateFile(row.cv);
  if (!file) return none();
  return new Response(new Uint8Array(file.data), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="CV.pdf"', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}
