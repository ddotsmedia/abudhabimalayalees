// Operator details still pending. Fill in each value once confirmed;
// until then the pages show a neutral fallback. Contact email and phone
// come from the admin settings (site_config:contact_email / contact_phone).
export const SITE_INFO = {
  adminContactPhone: '+971558984588' as string | null,
  operatorName: 'Abudhabi Malayalees' as string | null, // official name, confirmed by the owner 2026-12-24
  operatorAddress: null as string | null,
  dataRetention: null as string | null,
  advertisingOptions: null as string | null,
};

export function infoOr(value: string | null, fallback = 'Details will be published shortly.'): string {
  return value ?? fallback;
}
