import type { Metadata } from 'next';
import { StaticPage } from '@/components/static-page';
import { SITE_INFO, infoOr } from '@/lib/site-info';

export const metadata: Metadata = {
  title: 'Privacy Policy | Abu Dhabi Malayalees',
  description: 'How Abu Dhabi Malayalees collects and uses personal information.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <StaticPage title="Privacy Policy">
      <h2 className="font-heading text-xl font-semibold">Who we are</h2>
      <p>{infoOr(SITE_INFO.operatorName)}</p>

      <h2 className="font-heading text-xl font-semibold">What we collect</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Community group membership: name, WhatsApp number, UAE residence area, Kerala native place and profession.</li>
        <li>Privilege card application: name, WhatsApp number, UAE residence area and Kerala native place. We do not collect Emirates ID numbers or copies.</li>
        <li>Website accounts: the details you enter when you register.</li>
      </ul>

      <h2 className="font-heading text-xl font-semibold">How we use it</h2>
      <p>We use these details only to process your application or account, and to contact you about it.</p>

      <h2 className="font-heading text-xl font-semibold">Who sees it</h2>
      <p>Only the staff who process applications. We do not sell personal information.</p>

      <h2 className="font-heading text-xl font-semibold">How long we keep it</h2>
      <p>{infoOr(SITE_INFO.dataRetention)}</p>

      <h2 className="font-heading text-xl font-semibold">Your choices</h2>
      <p>You can ask us to correct or delete your information through the <a href="/contact" className="underline text-gold">contact page</a>.</p>
    </StaticPage>
  );
}
