import { describe, expect, it } from 'vitest';
import { contactDetails, langOf } from '@/lib/ask-topics';

describe('ask the community', () => {
  it('warns about contact details only', () => {
    expect(contactDetails('Call me on 050 123 4567')).toMatch(/phone or ID/);
    expect(contactDetails('write to a@b.com')).toMatch(/email/);
    expect(contactDetails('see www.example.ae')).toMatch(/web address/);
    expect(contactDetails('The fee was AED 1,250 in 2026, for 2 people.')).toBeNull();
  });
  it('knows Malayalam', () => {
    expect(langOf('വിസ എങ്ങനെ പുതുക്കാം?')).toBe('ml');
    expect(langOf('How?')).toBeUndefined();
  });
});
