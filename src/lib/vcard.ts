// Profile Enhancement Phase 2.2 task 4 — pure string-builder, no
// library dependency, same shape as calendar-links.ts's own
// `buildIcsContent` (this app's only other hand-rolled RFC-format text
// export before this phase). vCard 3.0 (broadest real-world import
// compatibility — 4.0 support is inconsistent across older phone
// contact apps) per RFC 2426, CRLF line endings as the spec requires.
function escapeVCardText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
}

export type VCardInput = {
  name: string;
  occupation: string | null;
  company: string | null;
  phone: string | null;
  email: string | null;
  profileUrl: string;
  photoBase64: string | null; // raw base64, no data: prefix
};

export function buildVCard(input: VCardInput): string {
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escapeVCardText(input.name)}`, `N:${escapeVCardText(input.name)};;;;`];

  if (input.company || input.occupation) {
    lines.push(`ORG:${escapeVCardText(input.company ?? '')}`);
  }
  if (input.occupation) lines.push(`TITLE:${escapeVCardText(input.occupation)}`);
  if (input.phone) lines.push(`TEL;TYPE=CELL:${escapeVCardText(input.phone)}`);
  if (input.email) lines.push(`EMAIL:${escapeVCardText(input.email)}`);
  lines.push(`URL:${escapeVCardText(input.profileUrl)}`);
  if (input.photoBase64) lines.push(`PHOTO;ENCODING=b;TYPE=JPEG:${input.photoBase64}`);

  lines.push('END:VCARD');
  return lines.join('\r\n');
}
