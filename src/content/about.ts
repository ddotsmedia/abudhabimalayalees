// Editable /about (v2) copy. Anything left null/empty is hidden on the page — no invented content.
// Fill these in (or move to admin settings later); WhatsApp link + email come from admin Settings.
export const ABOUT = {
  story: [null, null] as (string | null)[], // [how/when it started, what it has grown into]
  whatsappGroups: null as number | null, // shown as a stat once set
  tiers: {
    adm: { price: null as string | null, perks: ['Everything in Community', 'Voting at general meetings', 'Priority event seats'] },
    llh: { price: null as string | null, perks: ['Discounts at partner businesses', 'Healthcare partner offers'] },
  },
  // Also used for FAQ data (Google, AI assistants) and /llms.txt: plain facts only, true on the site today.
  faqs: [
    { q: 'What is Abu Dhabi Malayalees?', a: 'Abu Dhabi Malayalees is a free community website for Malayalees, people from Kerala, India, who live in Abu Dhabi, UAE. It brings jobs, businesses, healthcare listings, events, classifieds, news and guides together in one place.' },
    { q: 'Who can join?', a: 'Any Malayalee living or working in Abu Dhabi, including Al Ain and the Western Region.' },
    { q: 'How do I join Abu Dhabi Malayalees?', a: 'Fill in the group registration form with your name, WhatsApp number, area in Abu Dhabi, home place in Kerala and work. You get your own membership number, such as ADM-00012, straight away.' },
    { q: 'Is it free?', a: 'Yes. Group membership, website accounts, business listings and the LLH Privilege Card application are free.' },
    { q: 'What is the LLH Privilege Card?', a: 'It is a card for group members that gives discounts at partner hospitals in the UAE, as per LLH Hospital policy. One card covers the whole family.' },
    { q: 'How do I apply for the LLH Privilege Card?', a: 'Register as a group member first. Then apply with your membership number and the same WhatsApp number. You need an Abu Dhabi residence visa, a valid Emirates ID and health insurance.' },
    { q: 'Are members’ details shown on the website?', a: 'No. Only the admin team can see members’ details. The public website does not list members.' },
    { q: 'Can I list my business?', a: 'Yes. Any Malayalee business can be listed for free. An admin checks each listing before it is published.' },
  ],
  officeAddress: null as string | null,
};
