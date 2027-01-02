import { getSetting } from '@/lib/settings';
import { pageMetadata } from '@/lib/page-metadata';
import { StaticPage } from '@/components/static-page';
import { SITE_INFO, infoOr } from '@/lib/site-info';

export const metadata = pageMetadata({
  title: 'Privacy Policy',
  description: 'How Abudhabi Malayalees collects, uses and protects your personal information, and the choices you have about your details.',
  path: '/privacy',
});

export default async function PrivacyPage() {
  const email = await getSetting('site_config:contact_email').catch(() => null);

  return (
    <StaticPage title="Privacy Policy">
      <h2 className="font-heading text-xl font-semibold">Who we are</h2>
      <p>{infoOr(SITE_INFO.operatorName)}, a free community website for Malayalees in Abu Dhabi, UAE.</p>

      <h2 className="font-heading text-xl font-semibold">What we collect</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Community group membership: name, WhatsApp number, UAE residence area, Kerala native place and profession.</li>
        <li>Privilege card application: name, WhatsApp number, UAE residence area and Kerala native place. We do not collect Emirates ID numbers or copies.</li>
        <li>Privilege cards: when you apply for a company&apos;s card and tick the agreement box, your name, membership number, WhatsApp number, area and answer are shared with that company only.</li>
        <li>Support partners: company name, contact person, phone number, and email or website if you give them. Only the company name, type of business, area and website are public. The offer and the contact details are for our team only.</li>
        <li>Jobs: if you apply through this site, the person who posted that job can see your network profile, CV and WhatsApp number. You can take the application back. Job alerts save only the line of work and job type you choose. A report about a job is seen by our team only.</li>
        <li>Professional Network (only if you join): name, job title, industry, area, skills, experience, about you, work, education, languages, Kerala district, your photo, and what you are looking for or offering. An admin checks it, and only other approved members who show their own profile can see it. No email is shown. A WhatsApp number, if you add one, is shown only to a member you connect with: when you accept their request, or they accept yours. You can hide or delete it at any time. If you use them: a CV, which only members you are connected with can download; help requests, answers and recommendations, which an admin checks first; the meetups you say you will attend; who you block; and which profiles you opened, which the owner sees only as a number. The weekly email is sent only if you tick it. If you are a registered group member, your name, job, area, district and WhatsApp number can fill in the form for you to check, and other members see a “Registered member” badge only if you tick it. Your membership number is not shown.</li>
        <li>Posting a job: if you use “Fill the form for me”, an AI service (Groq) may read the message you paste. Phone numbers and email addresses are removed before it is sent.</li>
        <li>Website accounts: the details you enter when you register.</li>
        <li>Visitor statistics: we count page views and the kind of site a visit came from, without cookies. To count visitors we make a one-way code from the internet address and browser that changes every day. We do not store the address itself, and the codes are deleted after 90 days.</li>
      </ul>

      <h2 className="font-heading text-xl font-semibold">How we use it</h2>
      <p>We use these details only to process your application or account, and to contact you about it.</p>

      <h2 className="font-heading text-xl font-semibold">Who sees it</h2>
      <p>Only the staff who process applications, except the Professional Network profile you choose to show to other members. We do not sell personal information.</p>

      <h2 className="font-heading text-xl font-semibold">How long we keep it</h2>
      <p>{infoOr(SITE_INFO.dataRetention)}</p>

      <h2 className="font-heading text-xl font-semibold">Your choices</h2>
      <p>You can ask us to correct or delete your information through the <a href="/contact" className="underline text-gold">contact page</a>{email && <> or by email at <a href={`mailto:${email}`} className="underline text-gold">{email}</a></>}.</p>
    </StaticPage>
  );
}
