export const NOTICE_KINDS = [
  { slug: 'announcement', label: 'Announcement', many: 'Announcements', ml: 'അറിയിപ്പ്', tint: 'bg-[#e6eeff] text-[#1f4fd8]' },
  { slug: 'condolence', label: 'Condolence', many: 'Condolences', ml: 'അനുശോചനം', tint: 'bg-[#ece9fb] text-[#4a3d8f]' },
  { slug: 'lost', label: 'Lost', many: 'Lost', ml: 'നഷ്ടപ്പെട്ടു', tint: 'bg-[#fff0dc] text-[#8a4b00]' },
  { slug: 'found', label: 'Found', many: 'Found', ml: 'കണ്ടുകിട്ടി', tint: 'bg-[#e3f5ea] text-[#0b6b3a]' },
  { slug: 'service', label: 'Service needed', many: 'Services needed', ml: 'സേവനം ആവശ്യം', tint: 'bg-[#e6f0ff] text-[#1f4fd8]' },
] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number]['slug'];
export const NOTICE_SLUGS = NOTICE_KINDS.map((k) => k.slug) as [NoticeKind, ...NoticeKind[]];
export const noticeKind = (slug: string) => NOTICE_KINDS.find((k) => k.slug === slug) ?? NOTICE_KINDS[0];
