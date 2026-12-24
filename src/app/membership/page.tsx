import Link from 'next/link';
import { pageMetadata } from '@/lib/page-metadata';
import { StaticPage } from '@/components/static-page';

export const metadata = pageMetadata({
  title: 'Membership',
  description: 'Three free ways to take part in Abudhabi Malayalees: a website account, group membership and the LLH Privilege Card.',
  path: '/membership',
});

const OPTIONS = [
  {
    title: 'Website account',
    body: 'Create an account to manage your profile. You also get your permanent membership number, always shown in your profile.',
    href: '/register',
    cta: 'Create an account',
  },
  {
    title: 'Community group membership',
    body: 'Join the Abudhabi Malayalees community group and get your membership number, without an account.',
    href: '/adm-group-registration',
    cta: 'Join the group',
  },
  {
    title: 'Privilege card',
    body: 'Apply for the free LLH privilege card with your membership number.',
    href: '/adm-llh-privilege-card',
    cta: 'Apply for the card',
  },
];

export default function MembershipPage() {
  return (
    <StaticPage title="Membership" intro="There are three ways to take part. Choose the one that fits you.">
      <ul className="space-y-4">
        {OPTIONS.map((o) => (
          <li key={o.href} className="rounded-lg border border-border bg-card p-5">
            <h2 className="font-heading text-lg font-semibold">{o.title}</h2>
            <p className="mt-1 text-text-secondary">{o.body}</p>
            <Link href={o.href} className="mt-3 inline-block font-semibold text-gold underline">
              {o.cta}
            </Link>
          </li>
        ))}
      </ul>
    </StaticPage>
  );
}
