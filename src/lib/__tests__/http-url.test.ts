import { describe, it, expect } from 'vitest';
import { isHttpUrl, httpUrlSchema } from '../http-url';

describe('isHttpUrl', () => {
  it.each([['https://example.com'], ['http://example.com/path?q=1'], ['https://sub.example.co.ae/a%20b']])('accepts %s', (v) => expect(isHttpUrl(v)).toBe(true));
  it.each([
    ['javascript:alert(1)'],
    ['JavaScript:alert(1)'],
    ['data:text/html;base64,PHNjcmlwdD4='],
    ['vbscript:msgbox(1)'],
    ['file:///etc/passwd'],
    ['ftp://example.com'],
    ['example.com'],
    ['//example.com'],
    [''],
    ['not a url'],
  ])('rejects %s', (v) => expect(isHttpUrl(v)).toBe(false));
});

describe('httpUrlSchema', () => {
  it('trims and accepts an https link', () => {
    expect(httpUrlSchema.parse('  https://jobs.example.com/apply  ')).toBe('https://jobs.example.com/apply');
  });
  it('rejects javascript: links', () => {
    expect(httpUrlSchema.safeParse('javascript:alert(1)').success).toBe(false);
  });
  it('rejects over-long values', () => {
    expect(httpUrlSchema.safeParse('https://example.com/' + 'a'.repeat(2000)).success).toBe(false);
  });
});
