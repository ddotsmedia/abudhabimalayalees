// Editable /about (v2) copy. Anything left null/empty is hidden on the page — no invented content.
// Fill these in (or move to admin settings later); WhatsApp link + email come from admin Settings.
export const ABOUT = {
  story: [null, null] as (string | null)[], // [how/when it started, what it has grown into]
  whatsappGroups: null as number | null, // shown as a stat once set
  faqs: [
    { q: 'Who can join?', a: 'Any Malayalee living or working in Abu Dhabi, including Al Ain and the Western Region. Basic membership is free.' },
    { q: 'How do I get into the WhatsApp groups?', a: 'Register on the website and choose your area; an admin adds you to the right group.' },
    { q: 'Can my business support the community?', a: 'Yes. List your business for free, sponsor an event, or offer discounts to card holders.' },
  ],
  officeAddress: null as string | null,
};
