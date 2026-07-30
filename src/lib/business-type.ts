import type { BUSINESS_TYPE_VALUES } from '@/server/db/schema/enums';

export type BusinessType = (typeof BUSINESS_TYPE_VALUES)[number];

// Advanced Business Registration Form — Step 1's visual type cards.
// Shared label text; icon choice lives with the client component that
// imports lucide-react directly (this file stays server-safe so it can
// also be imported from tRPC routers without pulling in an icon
// library there).
export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  sole_proprietor: 'Sole Proprietor',
  llc: 'LLC / Company',
  retail: 'Retail Business',
  manufacturing: 'Manufacturing',
  partnership: 'Partnership',
  online: 'Online Business',
  startup: 'Startup',
  other: 'Other',
};
