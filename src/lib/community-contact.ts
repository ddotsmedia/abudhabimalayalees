// Community team contact used on post-registration screens. Phone is E.164 (+971…).
// Same number the ADM group registration confirmation has always used.
export const COMMUNITY_CONTACT = { name: 'Abu Dhabi Malayalees', phone: '+971509379212' } as const;

export const waLink = (message: string) =>
  `https://wa.me/${COMMUNITY_CONTACT.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;

// Community WhatsApp group invite (https://chat.whatsapp.com/…). While empty, "join" links open a chat
// with the community team asking to be added.
export const WHATSAPP_GROUP_URL: string = '';

export const groupJoinLink = (message = 'Hi, I registered for the LLH Privilege Card. Please add me to the WhatsApp group.') =>
  WHATSAPP_GROUP_URL || waLink(message);
