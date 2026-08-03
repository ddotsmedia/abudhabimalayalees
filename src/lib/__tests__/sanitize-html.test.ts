import { describe, it, expect } from 'vitest';
import { sanitizeRichTextHtml, htmlToPlainText, resolveRichTextFields } from '@/lib/sanitize-html';

// Top 5 Priority Technologies session -- a real security-relevant unit
// test for the sanitize-html helper the immediately-prior PWA/Rich Text
// session shipped (every TipTap `*Html` mutation goes through this on
// the server before it ever reaches Postgres). BLOCKERS.md #245 already
// exercised this end-to-end against the real mutations with a real XSS
// payload and confirmed the result via direct `psql`; this test locks
// the same payload down as a fast, deterministic regression check that
// doesn't need a live DB.
describe('sanitize-html', () => {
  describe('sanitizeRichTextHtml', () => {
    it('strips <script> tags entirely', () => {
      const result = sanitizeRichTextHtml('<p>Hello</p><script>alert(1)</script>');
      expect(result).not.toContain('<script');
      expect(result).not.toContain('alert(1)');
      expect(result).toContain('<p>Hello</p>');
    });

    it('strips inline event-handler attributes like onerror', () => {
      const result = sanitizeRichTextHtml('<img src="x" onerror="alert(2)">');
      expect(result).not.toContain('onerror');
      expect(result).not.toContain('alert(2)');
    });

    it('strips a javascript: href', () => {
      const result = sanitizeRichTextHtml('<a href="javascript:alert(3)">click</a>');
      expect(result).not.toContain('javascript:');
    });

    it('sanitizes the exact combined XSS payload BLOCKERS.md #245 exercised against the real mutations', () => {
      const payload = '<p>Hello</p><script>alert(1)</script><img src=x onerror="alert(2)"><a href="javascript:alert(3)">click</a>';
      const result = sanitizeRichTextHtml(payload);
      expect(result).not.toContain('<script');
      expect(result).not.toContain('onerror');
      expect(result).not.toContain('javascript:');
      expect(result).toContain('<p>Hello</p>');
      expect(result).toContain('click');
    });

    it('forces rel="noopener noreferrer" onto a target="_blank" link', () => {
      const result = sanitizeRichTextHtml('<a href="https://example.com" target="_blank">link</a>');
      expect(result).toContain('rel="noopener noreferrer"');
    });

    it('allows the tags TipTap\'s own StarterKit extensions can actually produce', () => {
      const result = sanitizeRichTextHtml('<h1>Title</h1><p><strong>bold</strong> <em>italic</em></p><ul><li>item</li></ul><blockquote>quote</blockquote>');
      expect(result).toContain('<h1>Title</h1>');
      expect(result).toContain('<strong>bold</strong>');
      expect(result).toContain('<em>italic</em>');
      expect(result).toContain('<ul><li>item</li></ul>');
      expect(result).toContain('<blockquote>quote</blockquote>');
    });

    it('drops a disallowed tag not in TipTap\'s configured extension set', () => {
      const result = sanitizeRichTextHtml('<iframe src="https://evil.example"></iframe><p>safe</p>');
      expect(result).not.toContain('<iframe');
      expect(result).toContain('<p>safe</p>');
    });

    it('returns an empty string for empty input', () => {
      expect(sanitizeRichTextHtml('')).toBe('');
    });
  });

  describe('htmlToPlainText', () => {
    it('strips all tags and decodes entities', () => {
      expect(htmlToPlainText('<p>Tom &amp; Jerry</p>')).toBe('Tom & Jerry');
    });

    it('converts block-level tags into paragraph breaks', () => {
      expect(htmlToPlainText('<p>Hello</p><p>World</p>')).toBe('Hello\n\nWorld');
    });

    it('converts <br> into a single line break', () => {
      expect(htmlToPlainText('Line one<br>Line two')).toBe('Line one\nLine two');
    });

    it('never leaves a stray < or > from a stripped tag', () => {
      const result = htmlToPlainText('<script>alert(1)</script><p>safe</p>');
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
    });

    it('returns an empty string for empty input', () => {
      expect(htmlToPlainText('')).toBe('');
    });
  });

  describe('resolveRichTextFields', () => {
    it('derives the plain mirror fully from sanitized HTML when htmlInput is present', () => {
      const result = resolveRichTextFields('stale plain text', '<p>Real <strong>content</strong></p>', 500);
      expect(result.plain).toBe('Real content');
      expect(result.html).toContain('<p>Real <strong>content</strong></p>');
    });

    it('truncates the derived plain text to maxPlainLength', () => {
      const longHtml = `<p>${'a'.repeat(600)}</p>`;
      const result = resolveRichTextFields(null, longHtml, 50);
      expect(result.plain).not.toBeNull();
      expect(result.plain!.length).toBeLessThanOrEqual(50);
    });

    it('passes the plain value through unchanged when htmlInput is absent (backward compatibility)', () => {
      const result = resolveRichTextFields('just plain text', undefined, 500);
      expect(result.plain).toBe('just plain text');
      expect(result.html).toBeNull();
    });

    it('treats an empty-string htmlInput the same as absent', () => {
      const result = resolveRichTextFields('plain', '   ', 500);
      expect(result.plain).toBe('plain');
      expect(result.html).toBeNull();
    });

    it('sanitizes htmlInput even when deriving the plain mirror (no unsanitized script survives either field)', () => {
      const result = resolveRichTextFields(null, '<p>Hi</p><script>alert(1)</script>', 500);
      expect(result.html).not.toContain('<script');
      expect(result.plain).not.toContain('alert(1)');
    });
  });
});
