export const NETWORK_INDUSTRIES = ['Finance & Accounting', 'Banking & Insurance', 'Engineering & Construction', 'Oil, Gas & Energy', 'Healthcare', 'IT & Technology', 'Education', 'Sales & Marketing', 'Retail', 'HR & Admin', 'Legal', 'Logistics & Shipping', 'Real Estate', 'Media & Design', 'Government', 'Hospitality', 'Food & Catering', 'Skilled Trades', 'Driving & Transport', 'Home-based Business', 'Other'] as const;
export const NETWORK_AREAS = ['Abu Dhabi City', 'Mussafah', 'Mohammed Bin Zayed City', 'Khalifa City', 'Al Reem Island', 'Al Raha Beach', 'Yas Island', 'Baniyas', 'Al Ain', 'Al Dhafra', 'Other'] as const;
export const NETWORK_EXPERIENCE = ['Fresher', '1 to 3 years', '4 to 10 years', 'Over 10 years'] as const;
export const NETWORK_LANGUAGES = ['Malayalam', 'English', 'Arabic', 'Hindi', 'Tamil', 'Urdu'] as const;
export const NETWORK_DISTRICTS = ['Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam', 'Idukki', 'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram', 'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'] as const;
/** What a member offers to others. The key is the database column and the address-bar value. */
export const NETWORK_HELP = [
  { key: 'helpCv', label: 'CV review', tint: 'bg-[#d7f5ee] text-[#0b5a50]' },
  { key: 'helpMentoring', label: 'Mentoring', tint: 'bg-[#fdebd3] text-[#7a4300]' },
  { key: 'helpCareer', label: 'Career advice', tint: 'bg-[#ece3fb] text-[#4a2f8f]' },
  { key: 'helpInterview', label: 'Interview practice', tint: 'bg-[#e6eeff] text-[#1f4fd8]' },
  { key: 'helpReferral', label: 'Job referral', tint: 'bg-[#e3f5ea] text-[#0b6b3a]' },
  { key: 'helpBusiness', label: 'Business advice', tint: 'bg-[#fdf3cf] text-[#7a5600]' },
  { key: 'helpNewcomer', label: 'Newcomer guidance', tint: 'bg-[#fdeae2] text-[#a33a12]' },
  { key: 'helpVisa', label: 'Visa process guidance', tint: 'bg-[#e3f4f6] text-[#0b6e7a]' },
] as const;
/** Cover colour of a card, so each line of work is easy to spot. */
export const coverOf = (industry: string) => ['#0f766e', '#1f4fd8', '#8a4b00', '#4a3d8f', '#a33a12', '#0b6e7a', '#0b6b3a'][Math.max(0, NETWORK_INDUSTRIES.indexOf(industry as (typeof NETWORK_INDUSTRIES)[number])) % 7]!;
