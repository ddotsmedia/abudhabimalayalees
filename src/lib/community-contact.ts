// Community team contact used on post-registration screens. Phone is E.164 (+971…).
// Same number the ADM group registration confirmation has always used.
export const COMMUNITY_CONTACT = { name: 'Abu Dhabi Malayalees', phone: '+971509379212' } as const;

export const waLink = (message: string) =>
  `https://wa.me/${COMMUNITY_CONTACT.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
