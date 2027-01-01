import { pageMetadata } from '@/lib/page-metadata';
import { StaticPage } from '@/components/static-page';
import { FindNumberForm } from '@/components/member-access/find-number-form';

export const metadata = pageMetadata({ title: 'Find my membership number', description: 'Get your Abudhabi Malayalees membership number and member card again.', path: '/find-my-number', noindex: true });

export default function FindMyNumberPage() {
  return (
    <StaticPage title="Find my membership number">
      <div className="mx-auto w-full max-w-md"><FindNumberForm /></div>
    </StaticPage>
  );
}
