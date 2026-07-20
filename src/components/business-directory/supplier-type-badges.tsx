import { Factory, Truck, Store, Boxes, Wrench, Handshake, Repeat, type LucideIcon } from 'lucide-react';
import type { SupplierType } from '@/server/db/schema/enums';

// Business Directory Phase 8.2 task 4 — "each type has icon (factory for
// manufacturer, truck for distributor, etc.)." Same "plain lookup table
// colocated with the component that renders it" pattern as
// business-card.tsx's own CATEGORY_ICONS, not a separate lib file — this
// is presentational, not domain logic.
export const SUPPLIER_TYPE_ICONS: Record<SupplierType, LucideIcon> = {
  distributor: Truck,
  wholesaler: Boxes,
  manufacturer: Factory,
  retailer: Store,
  service_provider: Wrench,
  agent: Handshake,
  reseller: Repeat,
};

export const SUPPLIER_TYPE_LABELS: Record<SupplierType, string> = {
  distributor: 'Distributor',
  wholesaler: 'Wholesaler',
  manufacturer: 'Manufacturer',
  retailer: 'Retailer',
  service_provider: 'Service Provider',
  agent: 'Agent',
  reseller: 'Reseller',
};

// Task 3's own literal example ("Distributor = resells manufacturer's
// products") — the other 6 written in the same short one-line style, for
// the /business-register multi-select checkbox group.
export const SUPPLIER_TYPE_DESCRIPTIONS: Record<SupplierType, string> = {
  distributor: "Resells a manufacturer's products, usually across a wider territory.",
  wholesaler: 'Sells in bulk to other businesses, not directly to end customers.',
  manufacturer: 'Makes or produces the goods itself.',
  retailer: 'Sells products directly to end customers.',
  service_provider: 'Offers a service rather than physical goods.',
  agent: 'Represents another business and arranges deals on its behalf, without taking ownership of the goods.',
  reseller: 'Buys finished goods and resells them, often online or in smaller quantities.',
};

// Business Directory Phase 8.2 task 3 — "/business-directory/[id] shows
// supplier type badges." A distinct, neutral (slate, not gold) chip
// style on purpose -- these classify a business's role in the supply
// chain, not a trust/quality signal like the gold VerificationTierBadge
// or review badges they sit alongside, and using the same gold treatment
// would visually conflate the two different kinds of badge.
export function SupplierTypeBadges({ types }: { types: SupplierType[] }) {
  if (types.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {types.map((type) => {
        const Icon = SUPPLIER_TYPE_ICONS[type];
        return (
          <span
            key={type}
            className="inline-flex items-center gap-1 rounded-full bg-slate-500/10 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            <Icon className="size-3.5" strokeWidth={1.75} />
            {SUPPLIER_TYPE_LABELS[type]}
          </span>
        );
      })}
    </div>
  );
}
