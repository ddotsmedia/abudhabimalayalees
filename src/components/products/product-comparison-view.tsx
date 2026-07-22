import Link from 'next/link';
import { Clock, Package, Store } from 'lucide-react';
import { CardCarousel } from '@/components/directory/card-carousel';
import { formatUnitPrice } from '@/lib/product-format';
import type { MOQ_UNIT_VALUES } from '@/server/db/schema/enums';

type MoqUnit = (typeof MOQ_UNIT_VALUES)[number];

// Business Directory Phase 13.1 -- the exact shape
// `comparison.compareProducts` returns, hand-mirrored here same as
// `ComparisonBusiness` (business-comparison-view.tsx) -- this codebase's
// own established "local type matching the procedure's row shape"
// convention, not `inferRouterOutputs`.
export type ComparisonProduct = {
  id: string;
  name: string;
  unitPrice: string;
  currency: string;
  minOrderQuantity: number;
  moqUnit: MoqUnit;
  leadTimeDays: number | null;
  business: { id: string; name: string };
};

// Same "index set of the winning value(s), nulls never win" helper as
// business-comparison-view.tsx's own `winningIndices` -- duplicated
// rather than shared across the two files since each has a slightly
// different set of metrics and this is a small, self-contained
// three-line helper, not core domain logic worth a shared lib module.
function winningIndices(values: (number | null)[], bestIsLowest = true): Set<number> {
  const real = values.filter((v): v is number => v != null);
  if (real.length === 0) return new Set();
  const best = bestIsLowest ? Math.min(...real) : Math.max(...real);
  const set = new Set<number>();
  values.forEach((v, i) => {
    if (v === best) set.add(i);
  });
  return set;
}

const WINNER_CLASS = 'font-semibold text-gold-text';

function ProductHeaderCell({ product }: { product: ComparisonProduct }) {
  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-gold/10 text-gold">
        <Package className="size-5" strokeWidth={1.75} />
      </div>
      <p className="font-heading text-sm font-semibold text-foreground">{product.name}</p>
      <Link href={`/business-directory/${product.business.id}`} className="flex items-center gap-1 text-xs text-gold hover:underline">
        <Store className="size-3" />
        {product.business.name}
      </Link>
    </div>
  );
}

// Task 3 -- "same desktop-table/mobile-swipe-card pattern" as the
// business comparison view. Lower is better on every metric here
// (price, MOQ, lead time), unlike the business comparison's mixed
// higher/lower-is-better metrics.
function ProductComparisonTable({ products }: { products: ComparisonProduct[] }) {
  const priceWinners = winningIndices(products.map((p) => Number(p.unitPrice)));
  const moqWinners = winningIndices(products.map((p) => p.minOrderQuantity));
  const leadWinners = winningIndices(products.map((p) => p.leadTimeDays));

  return (
    <div className="hidden w-full overflow-x-auto rounded-lg border border-border md:block">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            <th className="w-36 px-4 py-4 text-left align-bottom font-medium text-text-secondary">&nbsp;</th>
            {products.map((p) => (
              <th key={p.id} className="px-4 py-4">
                <ProductHeaderCell product={p} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-border">
            <td className="px-4 py-3 font-medium text-text-secondary">Price / unit</td>
            {products.map((p, i) => (
              <td key={p.id} className={`px-4 py-3 text-center ${priceWinners.has(i) ? WINNER_CLASS : 'text-foreground'}`}>
                {formatUnitPrice(p.unitPrice, p.currency, p.moqUnit)}
              </td>
            ))}
          </tr>
          <tr className="border-b border-border">
            <td className="px-4 py-3 font-medium text-text-secondary">Min. order qty</td>
            {products.map((p, i) => (
              <td key={p.id} className={`px-4 py-3 text-center ${moqWinners.has(i) ? WINNER_CLASS : 'text-foreground'}`}>
                {p.minOrderQuantity.toLocaleString()} {p.moqUnit}
              </td>
            ))}
          </tr>
          <tr className="border-b border-border">
            <td className="px-4 py-3 font-medium text-text-secondary">Lead time</td>
            {products.map((p, i) => (
              <td key={p.id} className={`px-4 py-3 text-center ${leadWinners.has(i) ? WINNER_CLASS : 'text-foreground'}`}>
                {p.leadTimeDays != null ? (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {p.leadTimeDays} day{p.leadTimeDays === 1 ? '' : 's'}
                  </span>
                ) : (
                  '—'
                )}
              </td>
            ))}
          </tr>
          <tr>
            <td className="px-4 py-3 font-medium text-text-secondary">Supplier</td>
            {products.map((p) => (
              <td key={p.id} className="px-4 py-3 text-center text-foreground">
                <Link href={`/business-directory/${p.business.id}`} className="text-gold hover:underline">
                  {p.business.name}
                </Link>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// Mobile -- same `CardCarousel` reuse (no swipe JS library, per task 3's
// own instruction) as the business comparison view's own mobile layout.
function ProductComparisonCards({ products }: { products: ComparisonProduct[] }) {
  const priceWinners = winningIndices(products.map((p) => Number(p.unitPrice)));
  const moqWinners = winningIndices(products.map((p) => p.minOrderQuantity));
  const leadWinners = winningIndices(products.map((p) => p.leadTimeDays));

  return (
    <div className="md:hidden">
      <CardCarousel>
        {products.map((p, i) => (
          <div key={p.id} className="w-[85vw] shrink-0 snap-start rounded-lg border border-border bg-card p-5">
            <ProductHeaderCell product={p} />

            <dl className="mt-4 flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-text-secondary">Price / unit</dt>
                <dd className={priceWinners.has(i) ? WINNER_CLASS : 'text-foreground'}>{formatUnitPrice(p.unitPrice, p.currency, p.moqUnit)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-text-secondary">Min. order qty</dt>
                <dd className={moqWinners.has(i) ? WINNER_CLASS : 'text-foreground'}>
                  {p.minOrderQuantity.toLocaleString()} {p.moqUnit}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-text-secondary">Lead time</dt>
                <dd className={leadWinners.has(i) ? WINNER_CLASS : 'text-foreground'}>
                  {p.leadTimeDays != null ? `${p.leadTimeDays} day${p.leadTimeDays === 1 ? '' : 's'}` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-text-secondary">Supplier</dt>
                <dd>
                  <Link href={`/business-directory/${p.business.id}`} className="text-gold hover:underline">
                    {p.business.name}
                  </Link>
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </CardCarousel>
    </div>
  );
}

export function ProductComparisonView({ products }: { products: ComparisonProduct[] }) {
  return (
    <div className="flex flex-col gap-4">
      <ProductComparisonTable products={products} />
      <ProductComparisonCards products={products} />
    </div>
  );
}
