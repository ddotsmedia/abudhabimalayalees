import { pageMetadata } from '@/lib/page-metadata';
import { StaticPage } from '@/components/static-page';
import { SITE_INFO, infoOr } from '@/lib/site-info';

export const metadata = pageMetadata({
  title: 'Terms of Service',
  description: 'The terms for using Abudhabi Malayalees, the free community website for Malayalees in Abu Dhabi, including posting and reviews.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <StaticPage title="Terms of Service">
      <h2 className="font-heading text-xl font-semibold">Operator</h2>
      <p>{infoOr(SITE_INFO.operatorName)}</p>

      <h2 className="font-heading text-xl font-semibold">Using the site</h2>
      <p>Use the site lawfully and respectfully. Do not post false, misleading or unlawful content.</p>

      <h2 className="font-heading text-xl font-semibold">Listings and information</h2>
      <p>
        Listings are provided by businesses and members. We aim to keep them accurate but do not guarantee them.
        Verify important details before relying on them.
      </p>

      <h2 className="font-heading text-xl font-semibold">Moderation</h2>
      <p>We may remove content or accounts that break these terms.</p>

      <h2 className="font-heading text-xl font-semibold">Changes</h2>
      <p>We may update these terms. The current version is always published on this page.</p>
    </StaticPage>
  );
}
