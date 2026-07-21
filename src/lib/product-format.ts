import type { MOQ_UNIT_VALUES } from '@/server/db/schema/enums';

type MoqUnit = (typeof MOQ_UNIT_VALUES)[number];

// Business Directory Phase 9.1 — display label for "price per unit"
// (task's own worked example, "AED 50/kg"). Distinct from the raw enum
// value used for the MOQ figure itself ("100 kg" reads fine with the
// plural-ish enum value directly; "AED 50/kg" needs the same word, but
// "AED 10/pieces" would read oddly, hence a singular map for the price
// line only).
//
// Business Directory Phase 9.2 -- extracted out of
// components/business-directory/products-grid.tsx (a 'use client'
// file) into this plain lib module. The new server-rendered product
// detail page (this phase's own unbriefed-but-necessary prerequisite)
// needs to format the exact same "AED 50/kg" price line, and a
// client-marked file's exports can't be called from a server
// component (Next.js hard-errors: "Attempted to call formatUnitPrice()
// from the server but formatUnitPrice is on the client" -- caught
// during this phase's own real-HTTP verification pass). products-grid.tsx
// re-exports both names from here so its own existing importers
// (BusinessProductsManager) keep working unchanged.
export const MOQ_UNIT_PRICE_SUFFIX: Record<MoqUnit, string> = {
  pieces: 'piece',
  kg: 'kg',
  liters: 'liter',
  meters: 'meter',
  boxes: 'box',
  pallets: 'pallet',
  tons: 'ton',
};

export function formatUnitPrice(unitPrice: string, currency: string, moqUnit: MoqUnit) {
  return `${currency} ${Number(unitPrice).toLocaleString()}/${MOQ_UNIT_PRICE_SUFFIX[moqUnit]}`;
}
