import { PageFaq } from '@/components/seo/page-faq';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { v2FontVars } from '@/components/v2/fonts';
import { SiteFooter } from '@/components/site-footer';
import { AdmGroupRegistrationForm } from '@/components/adm-group-registration/adm-group-registration-form';

export const metadata = pageMetadata({
  title: 'Join Free: Group Registration',
  description: 'Register free as an Abudhabi Malayalees member and get your membership number.',
  path: '/adm-group-registration',
});

export default function AdmGroupRegistrationPage() {
  return (
    <>
      <SiteHeader />
      <main className={`${v2FontVars} flex flex-1 flex-col bg-background px-4 py-10 sm:px-6`}>
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
            Join Abudhabi Malayalees
          </h1>
          <p className="mt-1 mb-6 text-text-secondary">
            Register once, free. You get your own membership number, which you also need to apply for the LLH Privilege Card.
          </p>
          <AdmGroupRegistrationForm />
        </div>
        <PageFaq page="registration" />
      </main>
      <SiteFooter />
    </>
  );
}
