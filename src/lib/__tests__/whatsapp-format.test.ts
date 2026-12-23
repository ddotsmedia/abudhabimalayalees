import { describe, it, expect } from 'vitest';
import { formatWhatsappInput, normalizeUaeWhatsapp } from '../llh-validation';

describe('formatWhatsappInput', () => {
  it.each([['0501234567'], ['501234567'], ['050 123 4567'], ['+971 50 123 4567'], ['971501234567'], ['00971501234567'], ['+9710501234567'], ['+971501234567']])('%s becomes the one format', (v) => {
    expect(formatWhatsappInput(v)).toBe('+971501234567');
    expect(normalizeUaeWhatsapp(formatWhatsappInput(v))).toBe('+971501234567');
  });
  it.each([['0501234567'], ['501234567'], ['+971501234567'], ['971501234567'], ['00971501234567']])('typed one key at a time: %s', (v) => {
    expect([...v].reduce((box, key) => formatWhatsappInput(box + key), '')).toBe('+971501234567');
  });
  it('can be cleared with backspace', () => {
    let box = '+971501234567';
    for (let i = 0; i < 13; i++) box = formatWhatsappInput(box.slice(0, -1));
    expect(box).toBe('');
  });
  it('extra digits are not taken, other countries are refused on submit', () => {
    expect(formatWhatsappInput('+97150123456789')).toBe('+971501234567');
    expect(normalizeUaeWhatsapp(formatWhatsappInput('+919876543210'))).toBeNull();
  });
});
