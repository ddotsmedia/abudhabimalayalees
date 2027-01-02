import { COMMUNITY_CONTACT } from '@/lib/community-contact';

export function GET() {
  const { name, phone } = COMMUNITY_CONTACT;
  if (!/^\+\d{8,15}$/.test(phone)) return new Response('Not configured', { status: 500 });
  const body = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${name}`, `ORG:${name}`, `TEL;TYPE=CELL,VOICE:${phone}`, 'END:VCARD', ''].join('\r\n');
  return new Response(body, {
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': 'attachment; filename="abu-dhabi-malayalees.vcf"',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
