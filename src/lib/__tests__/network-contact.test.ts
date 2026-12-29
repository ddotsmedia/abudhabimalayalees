import { describe, expect, it } from 'vitest';
import { hasContact } from '@/lib/network-contact';

describe('hasContact', () => {
  it.each(['Accountant, ABC Trading, 2019 - 2023', '2015-2018, 2019-2024', 'B.Com, Calicut University, 2012 to 2015', '01/2019 - 12/2023', 'ASP.NET, Node.js, C#', 'Sales Executive, Noon.com', 'ISO 9001:2015', 'Budget of 12,500,000 AED'])('allows %s', (t) => expect(hasContact(t)).toBe(false));
  it.each(['0501234567', '050.123.4567', '+971 50 123 4567', 'me@mail.com', 'name at gmail dot com', 'wa.me/971501234567', 'see www.site.com'])('blocks %s', (t) => expect(hasContact(t)).toBe(true));
});
