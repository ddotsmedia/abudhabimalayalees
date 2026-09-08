import { NextResponse, type NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';
import { db } from '@/server/db';
import { newsletterCampaigns } from '@/server/db/schema';

// 1x1 transparent GIF, served on every open — see admin-newsletter.ts's
// own comment on why open_count is a best-effort aggregate, not a
// per-recipient ledger.
const PIXEL = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBTAA7', 'base64');

export async function GET(_request: NextRequest, { params }: { params: Promise<{ campaignId: string }> }) {
  const { campaignId } = await params;

  // Fire-and-forget increment — never let a slow/failed DB write delay
  // or break pixel delivery to the recipient's mail client.
  void db
    .update(newsletterCampaigns)
    .set({ openCount: sql`${newsletterCampaigns.openCount} + 1` })
    .where(sql`${newsletterCampaigns.id} = ${campaignId}`)
    .catch((err) => console.error('[newsletter-track] failed to increment open count', err));

  return new NextResponse(PIXEL, {
    headers: {
      'Content-Type': 'image/gif',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}
