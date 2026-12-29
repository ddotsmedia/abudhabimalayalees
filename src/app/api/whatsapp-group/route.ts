import { NextResponse } from 'next/server';
import { getGroupInvite } from '@/server/group-invite';

export const dynamic = 'force-dynamic';

/** The top button of every page. A redirect, so the link set in Admin → Settings applies at once and is not written into pages. */
export async function GET() {
  return NextResponse.redirect(await getGroupInvite(), 302);
}
