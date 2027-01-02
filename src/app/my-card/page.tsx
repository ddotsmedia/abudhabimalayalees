import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { StaticPage } from '@/components/static-page';
import { DigitalCard } from '@/components/profile/digital-card';

export const metadata = { title: 'My membership card | Abudhabi Malayalees', robots: { index: false, follow: false } };

export default async function MyCardPage() {
  if (!(await auth.api.getSession({ headers: await headers() }))) redirect('/login?redirect=/my-card');
  return (
    <StaticPage title="My membership card">
      <DigitalCard />
    </StaticPage>
  );
}
