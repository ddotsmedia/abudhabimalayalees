export const NETWORK_INDUSTRIES = ['Finance & Accounting', 'Engineering & Construction', 'Healthcare', 'IT & Technology', 'Education', 'Sales & Marketing', 'Hospitality', 'Other'] as const;
export const NETWORK_AREAS = ['Abu Dhabi City', 'Mussafah', 'Mohammed Bin Zayed City', 'Khalifa City', 'Al Reem Island', 'Al Raha Beach', 'Yas Island', 'Baniyas', 'Al Ain', 'Al Dhafra', 'Other'] as const;
export const NETWORK_EXPERIENCE = ['Fresher', '1 to 3 years', '4 to 10 years', 'Over 10 years'] as const;
/** What a member offers to others. The key is the database column and the address-bar value. */
export const NETWORK_HELP = [
  { key: 'helpCv', label: 'CV review', tint: 'bg-[#d7f5ee] text-[#0b5a50]' },
  { key: 'helpMentoring', label: 'Mentoring', tint: 'bg-[#fdebd3] text-[#7a4300]' },
  { key: 'helpCareer', label: 'Career advice', tint: 'bg-[#ece3fb] text-[#4a2f8f]' },
] as const;
