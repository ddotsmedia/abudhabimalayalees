export const SUGGESTION_ABOUT = [
  { slug: 'website', label: 'Website' },
  { slug: 'whatsapp', label: 'WhatsApp group' },
  { slug: 'facebook', label: 'Facebook group' },
  { slug: 'social', label: 'Other social media' },
] as const;
export const SUGGESTION_KINDS = [
  { slug: 'feature', label: 'New feature' },
  { slug: 'improvement', label: 'Improvement' },
  { slug: 'change', label: 'Change' },
  { slug: 'other', label: 'Other feedback' },
] as const;
export const ABOUT_SLUGS = SUGGESTION_ABOUT.map((t) => t.slug) as [(typeof SUGGESTION_ABOUT)[number]['slug'], ...(typeof SUGGESTION_ABOUT)[number]['slug'][]];
export const KIND_SLUGS = SUGGESTION_KINDS.map((t) => t.slug) as [(typeof SUGGESTION_KINDS)[number]['slug'], ...(typeof SUGGESTION_KINDS)[number]['slug'][]];
