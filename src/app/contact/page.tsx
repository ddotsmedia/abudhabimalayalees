import { pageMetadata } from '@/lib/page-metadata';
import { StaticPage } from '@/components/static-page';
import { getSetting } from '@/lib/settings';
import { SITE_INFO } from '@/lib/site-info';

export const metadata = pageMetadata({
  title: 'Contact',
  description: 'Contact the Abu Dhabi Malayalees team with questions about membership, the LLH Privilege Card, business listings or the website.',
  path: '/contact',
});

export default async function ContactPage() {
  const [email, savedPhone] = await Promise.all([
    getSetting('site_config:contact_email'),
    getSetting('site_config:contact_phone'),
  ]);
  const phone = savedPhone || SITE_INFO.adminContactPhone;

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
