import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { v2FontVars } from '@/components/v2/fonts';
import { SiteFooter } from '@/components/site-footer';
import { AdmGroupRegistrationForm } from '@/components/adm-group-registration/adm-group-registration-form';

export const metadata = pageMetadata({
  title: 'Join Free: Group Registration',
  description: 'അബുദാബി മലയാളീസിൽ സൗജന്യമായി രജിസ്റ്റർ ചെയ്യൂ. Register free as an Abu Dhabi Malayalees member and get your membership number.',
  path: '/adm-group-registration',
});

export default function AdmGroupRegistrationPage() {
  return (
    <>
      <SiteHeader />
      <main lang="ml" className={`${v2FontVars} flex flex-1 flex-col bg-background px-4 py-10 sm:px-6`}>
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
            അബുദാബി മലയാളീസിൽ ചേരൂ
          </h1>
          <p className="mt-1 mb-6 text-text-secondary">
            ഒരിക്കൽ രജിസ്റ്റർ ചെയ്താൽ മതി, സൗജന്യമാണ്. നിങ്ങൾക്ക് സ്വന്തം മെമ്പർഷിപ്പ് നമ്പർ ലഭിക്കും. LLH പ്രിവിലേജ് കാർഡിന് അപേക്ഷിക്കാനും ഈ നമ്പർ വേണം.
          </p>
          <AdmGroupRegistrationForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
