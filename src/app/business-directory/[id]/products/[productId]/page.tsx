import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { Clock, Package } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { RequestQuoteButton } from '@/components/business-directory/request-quote-button';
import { InquiryButton } from '@/components/business-directory/inquiry-button';
import { getBusinessProfile } from '@/components/v2/directory-data';
import { formatUnitPrice } from '@/lib/product-format';
import { BulkOrderTierTable } from '@/components/business-directory/bulk-order-info';

export const metadata: Metadata = { title: 'Product | Abudhabi Malayalees' };

// Business Directory Phase 9.2 — unbriefed but necessary prerequisite:
// Business Directory Phase 9.1 only ever built the
// "/business-directory/[id]/products" grid, never a per-product detail
// page, but this phase's own task 3 ("product detail page shows
// Request Quote button") presupposes one exists — same gap Business
// Directory Phase 2.2 found and fixed for services with its own
// per-service detail page, which this page mirrors structurally
// (server-rendered shell fetching one product via the new
// `businesses.getProduct`, plus a client `RequestQuoteButton`).
export default async function ProductDetailPage({ params }: { params: Promise<{ id: string; productId: string }> }) {
  const { id, productId } = await params;
  const caller = await getServerCaller();

  const business = await caller.businesses.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!business) notFound();

  const product = await caller.businesses.getProduct({ id: productId }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!product || product.businessId !== id) notFound();

  // Business Directory Phase 9.3 task 3 -- "product detail page shows
  // bulk pricing table if tiers available." Fetched server-side, same
  // read-once posture as everything else on this page.
  // The same public number the business page shows.
  const whatsapp = (await getBusinessProfile(id))?.b.whatsapp;
  const bulkOrderInfo = await caller.businesses.getBulkOrderInfo({ businessId: id });

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <Link href={`/business-directory/${id}/products`} className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to {business.name} products
          </Link>

          <div className="mt-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
            {product.productPhotos[0] ? (
              <div className="relative -mx-6 -mt-6 aspect-video w-[calc(100%+3rem)] sm:-mx-8 sm:-mt-8 sm:w-[calc(100%+4rem)]">
                <Image
                  src={product.productPhotos[0]}
                  alt={`${business.name} - ${product.name}`}
                  fill
                  sizes="(max-width: 640px) 100vw, 700px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="-mx-6 -mt-6 flex aspect-video w-[calc(100%+3rem)] items-center justify-center bg-gold/10 text-gold sm:-mx-8 sm:-mt-8 sm:w-[calc(100%+4rem)]">
                <Package className="size-10" strokeWidth={1.5} />
              </div>
            )}

            <span className="mt-4 flex w-fit items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-text-secondary">{business.name}</span>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-foreground">{product.name}</h1>
            {product.sku && <p className="mt-0.5 text-xs text-text-secondary">SKU: {product.sku}</p>}
            <p className="mt-1 text-lg font-semibold text-gold">{formatUnitPrice(product.unitPrice, product.currency, product.moqUnit)}</p>
            <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-text-secondary">
              <span>
                MOQ: {product.minOrderQuantity.toLocaleString()} {product.moqUnit}
              </span>
              {product.leadTimeDays != null && (
                <span className="flex items-center gap-1">
                  <Clock className="size-4" />
                  Lead time: {product.leadTimeDays} day{product.leadTimeDays === 1 ? '' : 's'}
                </span>
              )}
            </p>
            {product.description && <p className="mt-3 text-sm text-foreground/90">{product.description}</p>}

            {/* Business Directory Phase 9.3 task 3 -- bulk pricing table,
                contextualized with this product's own unitPrice for a
                computed per-tier discounted price (nice-to-have per the
                brief's own "don't over-scope" note -- a plain qty ->
                discount% table alone would already satisfy it). */}
            {bulkOrderInfo.bulkOrderCapable && bulkOrderInfo.tiers.length > 0 && (
              <div className="mt-4 flex flex-col gap-2">
                <h2 className="text-sm font-semibold text-foreground">Bulk pricing</h2>
                <BulkOrderTierTable
                  tiers={bulkOrderInfo.tiers}
                  minQuantity={bulkOrderInfo.bulkOrderMinQuantity}
                  unitPrice={Number(product.unitPrice)}
                  currency={product.currency}
                />
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <RequestQuoteButton productId={product.id} productName={product.name} businessId={id} />
              {/* Business Directory Phase 11.3 task 1 -- a second,
                  distinct CTA alongside Phase 9.2's own structured
                  "Request Quote" button (quantity/urgency, member-
                  gated) -- this one's a general, anonymous-friendly
                  inquiry, see InquiryButton's own comment. */}
              <InquiryButton businessId={id} businessName={business.name} productId={product.id} productName={product.name} whatsapp={whatsapp} source="product_page" />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
