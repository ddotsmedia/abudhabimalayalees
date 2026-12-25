import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessProductsManager } from '@/components/business-directory/business-products-manager';

export const metadata: Metadata = { title: 'Business Products | Abudhabi Malayalees' };

// Business Directory Phase 9.1 task 3's own literal
// "/business-settings/products" — same real Server Component session
// check as every other /business-settings sub-page (middleware.ts's own
// PROTECTED_PREFIXES doesn't cover /business-settings at all, same gap
// Business Directory Phase 2.1's own /business-settings/services page
// already worked around this same way).
export default async function BusinessProductsSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login?redirect=/business-settings/products');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Products</h1>
            <p className="mt-1 text-text-secondary">Add, edit, or remove the B2B product catalog listed on your business profile.</p>
            <Link href="/business-settings" className="inline-flex min-h-11 items-center mt-1 text-sm text-gold hover:underline">
              Back to business settings &rarr;
            </Link>
          </div>
          <BusinessProductsManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
