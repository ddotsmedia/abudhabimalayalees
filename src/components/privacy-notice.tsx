import Link from 'next/link';

export function PrivacyNotice() {
  return (
    <p className="text-xs text-text-secondary">
      Your details are used only to process this request. Read our{' '}
      <Link href="/privacy" className="underline hover:text-gold">Privacy Policy</Link>.
    </p>
  );
}
