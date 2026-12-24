import { pageMetadata } from '@/lib/page-metadata';
import { StaticPage } from '@/components/static-page';
import { Actions, CallLink, InfoCard, OfficialLink } from '@/components/community/official-parts';

export const metadata = pageMetadata({
  title: 'Kerala and Indian Associations in Abu Dhabi',
  description: 'Registered Indian associations in Abu Dhabi and Al Ain, including Kerala Social Center and Abu Dhabi Malayalee Samajam, with phone numbers and websites.',
  path: '/associations',
});

const SOURCE = 'https://www.indembassyuae.gov.in/page/indian-community-in-uae/';
// Exactly the associations the Embassy of India lists. Add others only when an official list includes them.
const LIST: { name: string; phones: string[]; email: string; website?: string }[] = [
  { name: 'Kerala Social Center, Abu Dhabi', phones: ['02 631 4455', '02 631 4456'], email: 'info@kscabudhabi.com', website: 'http://www.kscabudhabi.com' },
  { name: 'Abu Dhabi Malayalee Samajam', phones: ['02 553 7600'], email: 'msamajam@gmail.com', website: 'http://www.samajam.ae' },
  { name: 'India Social & Cultural Center, Abu Dhabi', phones: ['02 673 0066'], email: 'info@iscabudhabi.com', website: 'http://iscabudhabi.com' },
  { name: 'Indian Islamic Center, Abu Dhabi', phones: ['02 642 4488'], email: 'iic@emirates.net.ae' },
  { name: 'Indian Ladies Association, Abu Dhabi', phones: ['02 883 6559'], email: 'ila762010@gmail.com' },
  { name: 'Indian Social Center, Al Ain', phones: ['03 722 1080'], email: 'iscalain@gmail.com' },
];

export default function AssociationsPage() {
  return (
    <StaticPage title="Kerala and Indian associations" intro="Registered Indian associations in Abu Dhabi and Al Ain, as listed by the Embassy of India.">
      {LIST.map((a) => (
        <InfoCard key={a.name} title={a.name}>
          <a href={`mailto:${a.email}`} className="inline-flex min-h-11 items-center self-start break-all text-gold underline">{a.email}</a>
          <Actions>
            {a.phones.map((p) => <CallLink key={p} number={p} />)}
            {a.website && <OfficialLink href={a.website}>Website</OfficialLink>}
          </Actions>
        </InfoCard>
      ))}
      <p className="text-sm text-text-secondary">
        Source: <a href={SOURCE} target="_blank" rel="noopener noreferrer" className="text-gold underline">Embassy of India, Abu Dhabi</a>. Last checked: 24 December 2026.
        Abudhabi Malayalees is a separate community and does not represent these associations.
      </p>
    </StaticPage>
  );
}
