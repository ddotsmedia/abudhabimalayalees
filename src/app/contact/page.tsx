import { Mail, Phone } from 'lucide-react';
import { pageMetadata } from '@/lib/page-metadata';
import { StaticPage } from '@/components/static-page';
import { getSetting } from '@/lib/settings';
import { SITE_INFO } from '@/lib/site-info';

export const metadata = pageMetadata({
  title: 'Contact',
  description: 'Contact the Abudhabi Malayalees team with questions about membership, the LLH Privilege Card, business listings or the website.',
  path: '/contact',
});

const BUTTON = 'inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-[10px] px-6 text-base font-semibold sm:w-auto';

export default async function ContactPage() {
  const [email, savedPhone] = await Promise.all([
    getSetting('site_config:contact_email'),
    getSetting('site_config:contact_phone'),
  ]);
  const phone = savedPhone || SITE_INFO.adminContactPhone;

  return (
    <StaticPage title="Contact" intro="Questions, corrections or support.">
      {email || phone ? (
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          {phone && (
            <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className={`${BUTTON} bg-v2-brand text-white hover:bg-v2-brand-hover`}>
              <Phone className="size-5" aria-hidden="true" /> Call {phone}
            </a>
          )}
          {email && (
            <a href={`mailto:${email}`} className={`${BUTTON} border border-[#cbd3e3] bg-white text-v2-ink hover:border-v2-brand`}>
              <Mail className="size-5" aria-hidden="true" /> {email}
            </a>
          )}
        </div>
      ) : (
        <p>Contact details will be published shortly.</p>
      )}
    </StaticPage>
  );
}
