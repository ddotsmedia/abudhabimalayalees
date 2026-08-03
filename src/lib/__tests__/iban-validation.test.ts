import { describe, it, expect } from 'vitest';
import { isValidIban, maskIban } from '@/lib/iban-validation';

// Top 5 Priority Technologies session -- real tests for the
// hand-rolled MOD-97 IBAN checksum from Business Registration Steps
// 5-7 (BLOCKERS.md #237), one of this session's own named "deterministic,
// pure function" test candidates. AE070331234567890123456 is a
// well-known publicly-documented example UAE IBAN used across UAE
// banking documentation/validators precisely because it passes the
// real MOD-97 checksum.
describe('iban-validation', () => {
  describe('isValidIban', () => {
    it('accepts a real, checksum-valid UAE IBAN', () => {
      expect(isValidIban('AE070331234567890123456')).toBe(true);
    });

    it('accepts the same IBAN with spaces (normalized before checking)', () => {
      expect(isValidIban('AE07 0331 2345 6789 0123 456')).toBe(true);
    });

    it('accepts the same IBAN typed lowercase', () => {
      expect(isValidIban('ae070331234567890123456')).toBe(true);
    });

    it('rejects an IBAN with a corrupted checksum digit', () => {
      expect(isValidIban('AE080331234567890123456')).toBe(false);
    });

    it('rejects a UAE IBAN that is not exactly 23 characters', () => {
      expect(isValidIban('AE07033123456789012345')).toBe(false); // 22 chars
      expect(isValidIban('AE0703312345678901234567')).toBe(false); // 24 chars
    });

    it('rejects a string with no valid IBAN shape', () => {
      expect(isValidIban('not an iban')).toBe(false);
    });

    it('rejects an empty string', () => {
      expect(isValidIban('')).toBe(false);
    });

    it('rejects a too-short generic (non-AE) IBAN', () => {
      expect(isValidIban('GB1234')).toBe(false);
    });
  });

  describe('maskIban', () => {
    it('keeps the first 4 and last 4 characters visible, masking the middle', () => {
      expect(maskIban('AE070331234567890123456')).toBe('AE07 •••• •••• 3456');
    });

    it('normalizes spacing/case before masking', () => {
      expect(maskIban('ae07 0331 2345 6789 0123 456')).toBe('AE07 •••• •••• 3456');
    });

    it('returns a too-short value unchanged rather than masking it', () => {
      expect(maskIban('AE0')).toBe('AE0');
    });
  });
});
