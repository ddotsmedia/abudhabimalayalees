import { describe, expect, it } from 'vitest';
import { COMMUNITY_CONTACT, waLink } from '@/lib/community-contact';
import { GET } from '@/app/api/contact-card/route';

describe('waLink', () => {
  it('returns a wa.me URL with digits only and an encoded message', () => {
    const url = waLink('Hi there & welcome');
    expect(url).toBe(`https://wa.me/${COMMUNITY_CONTACT.phone.replace(/\D/g, '')}?text=Hi%20there%20%26%20welcome`);
    expect(url.split('?')[0]).toMatch(/^https:\/\/wa\.me\/\d+$/);
  });
});

describe('GET /api/contact-card', () => {
  it('returns a vCard attachment with the configured number', async () => {
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toMatch(/^text\/vcard/);
    const body = await res.text();
    expect(body.startsWith('BEGIN:VCARD')).toBe(true);
    expect(body).toContain('TEL;TYPE=CELL,VOICE:' + COMMUNITY_CONTACT.phone);
  });
});
