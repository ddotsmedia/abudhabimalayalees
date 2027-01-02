import { headers } from 'next/headers';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { StaticPage } from '@/components/static-page';
import { PrivilegeCardList } from '@/components/privilege/card-list';

export const metadata: Metadata = {
  title: 'Privilege cards for members | Abudhabi Malayalees',
  description: 'Privilege cards from partner companies for Abudhabi Malayalees members. Free for members.',
  alternates: { canonical: '/privilege-cards' },
};

export default async function PrivilegeCardsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  return (
    <StaticPage title="Privilege cards">
      <p className="mb-6 text-center text-text-secondary">Free for Abudhabi Malayalees members.</p>
      <PrivilegeCardList signedIn={!!session} />
    </StaticPage>
  );
}
