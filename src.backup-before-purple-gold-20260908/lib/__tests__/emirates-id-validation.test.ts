import { describe, it, expect } from 'vitest';
import { isValidEmiratesId, formatEmiratesId, maskEmiratesId } from '@/lib/emirates-id-validation';

// Top 5 Priority Technologies session -- real tests for the Emirates ID
// format validator from Business Registration Steps 5-7 (see the
// file's own comment: format-only, "784-YYYY-NNNNNNN-N," since the UAE
// federal authority has never published a real checksum algorithm).
describe('emirates-id-validation', () => {
  describe('isValidEmiratesId', () => {
    it('accepts a correctly-shaped Emirates ID', () => {
      expect(isValidEmiratesId('784-1990-1234567-1')).toBe(true);
    });

    it('rejects a value with the wrong prefix', () => {
      expect(isValidEmiratesId('785-1990-1234567-1')).toBe(false);
    });

    it('rejects a value missing the dashes', () => {
      expect(isValidEmiratesId('784199012345671')).toBe(false);
    });

    it('rejects a value with too few digits in the middle group', () => {
      expect(isValidEmiratesId('784-1990-123456-1')).toBe(false);
    });

    it('rejects an empty string', () => {
      expect(isValidEmiratesId('')).toBe(false);
    });
  });

  describe('formatEmiratesId', () => {
    it('inserts dashes into a raw 15-digit 784-prefixed number', () => {
      expect(formatEmiratesId('784199012345671')).toBe('784-1990-1234567-1');
    });

    it('strips stray spaces/dashes before re-normalizing', () => {
      expect(formatEmiratesId('784 1990 1234567 1')).toBe('784-1990-1234567-1');
      expect(formatEmiratesId('784-1990-1234567-1')).toBe('784-1990-1234567-1');
    });

    it('returns the trimmed input unchanged when it does not look like a 784-prefixed 15-digit number', () => {
      expect(formatEmiratesId('  not an id  ')).toBe('not an id');
      expect(formatEmiratesId('12345')).toBe('12345');
    });
  });

  describe('maskEmiratesId', () => {
    it('masks the year and serial, keeping only the 784 prefix and final check digit', () => {
      expect(maskEmiratesId('784-1990-1234567-1')).toBe('784-••••-•••••••-1');
    });

    it('returns an invalid-shaped id unchanged rather than masking it', () => {
      expect(maskEmiratesId('not-a-valid-id')).toBe('not-a-valid-id');
    });
  });
});
