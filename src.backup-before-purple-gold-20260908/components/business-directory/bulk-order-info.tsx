import { Percent } from 'lucide-react';

// Business Directory Phase 9.3 task 3 — "/business-directory/[id] shows
// 'Bulk Order Specialist' badge if enabled + discount table." Emerald,
// not gold (VerificationTierBadge, a trust/compliance tier) or slate
// (SupplierTypeBadges, a supply-chain-role classification) — this is a
// third, distinct kind of signal (a pricing/commercial capability), so
// it gets its own color rather than reusing either existing badge
// treatment. Documented choice, see BLOCKERS.md.
export function BulkOrderSpecialistBadge({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
      <Percent className="size-4" strokeWidth={2} />
      Bulk Order Specialist
    </span>
  );
}

export type BulkOrderTier = { qty: number; discountPercent: number };

// Task 3's plain "qty threshold -> discount %" table, shared by the
// business detail page and the product detail page (the latter adds an
// optional per-tier computed price when `unitPrice` is given — see that
// page's own usage). `tiers` is expected pre-sorted ascending by qty
// (server-side sort in `businesses.setBulkOrderInfo`), so this
// component doesn't re-sort.
export function BulkOrderTierTable({
  tiers,
  minQuantity,
  unitPrice,
  currency,
}: {
  tiers: BulkOrderTier[];
  minQuantity?: number | null;
  unitPrice?: number | null;
  currency?: string | null;
}) {
  if (tiers.length === 0) return null;

  return (
    <div className="w-full overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50 text-left text-text-secondary">
            <th className="px-3 py-2 font-medium">Order quantity</th>
            <th className="px-3 py-2 font-medium">Discount</th>
            {unitPrice != null && <th className="px-3 py-2 font-medium">Price per unit</th>}
          </tr>
        </thead>
        <tbody>
          {tiers.map((tier) => (
            <tr key={tier.qty} className="border-b border-border last:border-0">
              <td className="px-3 py-2 text-foreground">{tier.qty.toLocaleString()}+</td>
              <td className="px-3 py-2 font-medium text-emerald-700 dark:text-emerald-400">{tier.discountPercent}% off</td>
              {unitPrice != null && (
                <td className="px-3 py-2 text-foreground">
                  {currency ?? 'AED'} {(unitPrice * (1 - tier.discountPercent / 100)).toFixed(2)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {minQuantity != null && (
        <p className="border-t border-border bg-muted/30 px-3 py-2 text-xs text-text-secondary">
          Minimum order for bulk pricing: {minQuantity.toLocaleString()}
        </p>
      )}
    </div>
  );
}
