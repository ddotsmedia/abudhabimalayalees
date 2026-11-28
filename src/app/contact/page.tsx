import type { Metadata } from 'next';
import { StaticPage } from '@/components/static-page';
import { getSetting } from '@/lib/settings';

export const metadata: Metadata = {
  title: 'Contact | Abu Dhabi Malayalees',
  description: 'Contact Abu Dhabi Malayalees.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const [email, phone] = await Promise.all([
    getSetting('site_config:contact_email'),
    getSetting('site_config:contact_phone'),
  ]);

  return (
    <StaticPage title="Contact" intro="Questions, corrections or support.">
      {email || phone ? (
        <ul className="space-y-2">
          {email && (
            <li>
              Email:{' '}
              <a href={`mailto:${email}`} className="underline text-gold">{email}</a>
            </li>
          )}
          {phone && (
            <li>
              Phone:{' '}
              <a href={`tel:${phone}`} className="underline text-gold">{phone}</a>
            </li>
          )}
        </ul>
      ) : (
        <p>Contact details will be published shortly.</p>
      )}
    </StaticPage>
  );
}
