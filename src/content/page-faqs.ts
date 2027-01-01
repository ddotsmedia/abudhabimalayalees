// Short answers shown on main pages, also sent as FAQ data and in /llms.txt. Plain facts only, true on the site today.
export type Faq = { q: string; a: string };

export const PAGE_FAQS = {
  registration: {
    path: '/adm-group-registration',
    faqs: [
      { q: 'How do I join the Abudhabi Malayalees group?', a: 'Fill in the group registration form with your name, WhatsApp number, area in Abu Dhabi, home country, state, place and work. You get your own membership number straight away.' },
      { q: 'Is there a joining fee?', a: 'No. Membership is free.' },
      { q: 'Who can see my details?', a: 'Only the admin team. The public website does not list members.' },
    ],
  },
  jobs: {
    path: '/jobs',
    faqs: [
      { q: 'How can a Malayalee find a job in Abu Dhabi here?', a: 'Open the Jobs page, search by your line of work and apply the way each job says. Our team checks a job before it appears.' },
      { q: 'Should I pay to apply for a job?', a: 'No. Genuine employers never ask for fees to apply. Report any listing that does.' },
      { q: 'Can I post a job?', a: 'Yes, free. Sign in and post it; it appears after our team has checked it.' },
    ],
  },
  directory: {
    path: '/business-directory',
    faqs: [
      { q: 'How do I find Malayalee businesses in Abu Dhabi?', a: 'Search the business directory by name, category or area. Each listing is checked by an admin before it is published.' },
      { q: 'Is listing a business free?', a: 'Yes. Any Malayalee business can be listed free.' },
    ],
  },
  events: {
    path: '/events',
    faqs: [
      { q: 'Where can I find Malayalee events in Abu Dhabi?', a: 'The Events page lists coming celebrations, meetups and programmes. Our team checks each event before it appears.' },
      { q: 'Can our association add its event?', a: 'Yes, free. Sign in and submit the event; it appears after it has been checked.' },
    ],
  },
  associations: {
    path: '/associations',
    faqs: [
      { q: 'Which Kerala associations are there in Abu Dhabi?', a: 'This page lists Indian associations in Abu Dhabi and Al Ain from the Embassy of India list, including Kerala Social Center and Abu Dhabi Malayalee Samajam, with phone numbers and maps.' },
      { q: 'How can our organisation get a page?', a: 'Use “Register your organisation”. It is free, and our team checks the details first.' },
    ],
  },
} satisfies Record<string, { path: string; faqs: Faq[] }>;
