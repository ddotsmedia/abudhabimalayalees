import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { VaultSection } from '@/components/profile/vault-section';

export const metadata: Metadata = { title: 'Document Vault | Abu Dhabi Malayalees' };

export default function VaultPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Document Vault</h1>
            <p className="mt-1 text-text-secondary">
              Securely store licenses, certificates, and registration documents. Files are encrypted at rest and every
              download is logged.
            </p>
          </div>
          <VaultSection />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
