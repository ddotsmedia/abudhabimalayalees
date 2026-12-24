import { notRejected } from '@/server/group-membership';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { CircleCheck, CircleX } from 'lucide-react';
import { StaticPage } from '@/components/static-page';
import { db } from '@/server/db';
import { admGroupRegistrations } from '@/server/db/schema';

export const metadata = { title: 'Card check | Abudhabi Malayalees', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

// What a shop sees after scanning the QR. Only valid or not valid: never a name, number or any other detail.
export default async function CardCheckPage({ params }: { params: Promise<{ code: string }> }) {
  const code = z.string().uuid().safeParse((await params).code);
  const [row] = code.success ? await db.select({ id: admGroupRegistrations.id }).from(admGroupRegistrations).where(and(eq(admGroupRegistrations.cardCode, code.data), notRejected)).limit(1) : [];
  const Icon = row ? CircleCheck : CircleX;
  return (
    <StaticPage title="Card check">
      <div data-testid="card-result" className={`flex flex-col items-center gap-3 rounded-2xl p-10 text-center text-white ${row ? 'bg-[#0b6b3a]' : 'bg-[#a11d1d]'}`}>
        <Icon className="size-16" aria-hidden="true" />
        <p className="text-3xl font-bold">{row ? 'Valid' : 'Not valid'}</p>
        <p>{row ? 'This is an Abudhabi Malayalees membership card.' : 'This is not an Abudhabi Malayalees membership card.'}</p>
        <p className="text-sm">Checked {new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' })}</p>
      </div>
    </StaticPage>
  );
}
