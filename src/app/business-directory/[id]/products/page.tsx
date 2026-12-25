import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { ProductsGrid } from '@/components/business-directory/products-grid';

export const metadata: Metadata = { title: 'Products | Abudhabi Malayalees' };

// Business Directory Phase 9.1 task 3 — "/business-directory/[id]/products
// page (grid of product cards)," same server-shell-plus-client-grid split
// as /business-directory/[id]/case-studies (this page's own header/back
// link render server-side; the filterable grid itself is a client
// component, same reasoning CertificationsGrid on the parent detail page
// already established — search/range filters need real interactivity).
export default async function BusinessProductsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const caller = await getServerCaller();

  const business = await caller.businesses.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!business) notFound();

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
          <Link href={`/business-directory/${id}`} className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to {business.name}
          </Link>
          <h1 className="mt-4 font-heading text-2xl font-semibold text-foreground sm:text-3xl">Products</h1>
          <p className="mt-1 text-text-secondary">B2B product catalog from {business.name}.</p>

          <div className="mt-8">
            <ProductsGrid businessId={id} />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
