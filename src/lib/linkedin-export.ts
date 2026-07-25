// Profile Enhancement Phase 2.3 task 5 — "text file formatted for easy
// copy-paste into LinkedIn profile sections." LinkedIn has no public
// write API for personal profiles (Registration Phase 1.1's OAuth
// integration is login-only, not profile-write scope), so this is
// plain, section-labeled text a member reads and pastes by hand — same
// "no library, pure string builder" precedent as vcard.ts/
// calendar-links.ts.
export type LinkedInExportInput = {
  name: string;
  occupation: string | null;
  company: string | null;
  summary: string | null;
  experience: string | null;
  education: string | null;
  skillNames: string[];
  email: string | null;
  phone: string | null;
  profileUrl: string;
  socialLinks: { platform: string; profileUrl: string }[];
};

function section(title: string, body: string): string {
  return `=== ${title} ===\n${body}\n`;
}

export function buildLinkedInText(input: LinkedInExportInput): string {
  const headline = [input.occupation, input.company ? `at ${input.company}` : null].filter(Boolean).join(' ') || 'Not provided';

  const parts = [
    `LinkedIn Profile Export for ${input.name}`,
    'Copy each section below into the matching field on your LinkedIn profile.\n',
    section('HEADLINE', headline),
    section('ABOUT', input.summary || 'Not provided'),
    section('EXPERIENCE', input.experience || 'Not provided'),
    section('EDUCATION', input.education || 'Not provided'),
    section('SKILLS', input.skillNames.length > 0 ? input.skillNames.join(', ') : 'Not provided'),
    section(
      'CONTACT INFO',
      [input.email ? `Email: ${input.email}` : null, input.phone ? `Phone: ${input.phone}` : null, `Website: ${input.profileUrl}`]
        .filter(Boolean)
        .join('\n'),
    ),
  ];

  if (input.socialLinks.length > 0) {
    parts.push(section('OTHER SOCIAL LINKS', input.socialLinks.map((s) => `${s.platform}: ${s.profileUrl}`).join('\n')));
  }

  return parts.join('\n');
}
