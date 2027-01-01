import { pageMetadata } from '@/lib/page-metadata';
import { StaticPage } from '@/components/static-page';
import { CheckMemberForm } from '@/components/member-access/check-member-form';

export const metadata = pageMetadata({ title: 'Check a member', description: 'Partner shops can check an Abudhabi Malayalees member card number.', path: '/verify-member', noindex: true });

export default function VerifyMemberPage() {
  return (
    <StaticPage title="Check a member">
      <p className="mb-6 text-center text-text-secondary">For our partner shops: enter the number on the member&apos;s card. No name or phone number is shown.</p>
      <CheckMemberForm />
    </StaticPage>
  );
}
