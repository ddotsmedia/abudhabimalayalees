import { StaticPage } from '@/components/static-page';
import { FindNumberForm } from '@/components/member-access/find-number-form';

export const metadata = { title: 'Find my membership number | Abudhabi Malayalees', robots: { index: false, follow: false } };

export default function FindMyNumberPage() {
  return (
    <StaticPage title="Find my membership number">
      <div className="mx-auto w-full max-w-md"><FindNumberForm /></div>
    </StaticPage>
  );
}
