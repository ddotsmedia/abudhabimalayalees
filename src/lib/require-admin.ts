import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getClientIp } from '@/lib/get-client-ip';
import { logAdminAction } from '@/lib/admin-audit';

// Route Handlers sit outside tRPC; same check as adminProcedure. Returns a response to send back, or null when the caller is an admin.
export async function requireAdminResponse(): Promise<NextResponse | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  if (session.user.role !== 'admin') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
  return null;
}

// Same as requireAdminResponse, but also hands back what a *mutating* admin route needs to write its audit row.
// tRPC admin mutations are logged automatically by adminProcedure's middleware; REST handlers must call `audit(...)`
// themselves after the change succeeds (the REST equivalent of that middleware).
export async function requireAdminForMutation(): Promise<
  { denied: NextResponse; audit?: undefined } | { denied: null; audit: (path: string, input: unknown) => Promise<void> }
> {
  const hdrs = await headers();
  const session = await auth.api.getSession({ headers: hdrs });
  if (!session?.user) return { denied: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }) };
  if (session.user.role !== 'admin') return { denied: NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 }) };
  const adminId = session.user.id;
  const ip = getClientIp(hdrs);
  return { denied: null, audit: (path, input) => logAdminAction({ adminId, path, input, ipAddress: ip === 'unknown' ? null : ip }) };
}
