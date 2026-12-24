import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { v2FontVars } from '@/components/v2/fonts';
import { EditRegistrationForm } from '@/components/adm-group-registration/edit-registration-form';

export const metadata = { title: 'Edit registration | Abudhabi Malayalees', robots: { index: false, follow: false } };

export default function EditRegistrationPage() {
  return (
    <>
      <SiteHeader />
      <main lang="ml" className={`${v2FontVars} flex flex-1 flex-col bg-background px-4 py-10 sm:px-6`}>
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">രജിസ്ട്രേഷൻ വിവരങ്ങൾ തിരുത്തുക</h1>
          <p className="mt-1 mb-6 text-text-secondary">ഗ്രൂപ്പ് രജിസ്ട്രേഷനിലും LLH കാർഡ് അപേക്ഷയിലും മാറ്റം വരും. മെമ്പർഷിപ്പ് നമ്പർ മാറില്ല.</p>
          <EditRegistrationForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
