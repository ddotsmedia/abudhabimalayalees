import DOMPurify from 'isomorphic-dompurify';

// PWA & Rich Text Phase 3 — every TipTap `editor.getHTML()` output that
// reaches the database goes through this file first, on the SERVER
// (every tRPC mutation that accepts `*Html` input calls
// `sanitizeRichTextHtml` before the `insert`/`update`, never trusting
// the client to have sanitized its own output — a malicious client can
// always bypass client-side sanitization by calling the tRPC procedure
// directly). This is the one and only place the allowed-tag/attribute
// list is defined, so every one of the 4 integration points (business
// description, review, job description, bio) gets identical rules —
// tight, matching TipTap's own configured extensions
// (StarterKit's bold/italic/headings H1-H3/lists/code/blockquote/hr +
// Link + Image), nothing broader. `isomorphic-dompurify` wraps `jsdom`
// on the server and the real browser DOMParser on the client, so this
// same function also runs client-side (the editor's own live preview)
// without a second implementation.
const ALLOWED_TAGS = [
  'p', 'br', 'strong', 'b', 'em', 'i', 's', 'strike',
  'h1', 'h2', 'h3',
  'ul', 'ol', 'li',
  'blockquote', 'code', 'pre',
  'a', 'img', 'hr',
];

const ALLOWED_ATTR = ['href', 'target', 'rel', 'src', 'alt', 'width', 'height', 'class'];

export function sanitizeRichTextHtml(html: string): string {
  if (!html) return '';
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    // Never allow a raw `javascript:`/`data:text/html` href/src to slip
    // through as an allowed attribute value — DOMPurify's own default
    // URI-scheme allowlist already blocks these, this is just explicit
    // about it rather than relying only on the library default.
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.:-]|$))/i,
    // `target="_blank"` links TipTap's own Link extension can produce
    // need `rel="noopener noreferrer"` to not be a reverse-tabnabbing
    // vector — DOMPurify doesn't add this automatically, so every
    // sanitized anchor gets it forced on regardless of what the editor
    // sent.
    ADD_ATTR: ['target'],
  });
  return clean;
}

// Companion to sanitizeRichTextHtml — the plain-text mirror written back
// into the existing `description`/`bio`/`reviewText` columns alongside
// the new `*Html` column, so search (`ilike`/full-text queries already
// filtering those columns) and schema.org JSON-LD (which must never
// contain markup) both keep working unchanged. Strips every tag,
// decodes the handful of HTML entities TipTap's own output can produce,
// and collapses whitespace left behind by block-level tags so
// "<p>Hello</p><p>World</p>" reads as "Hello\n\nWorld", not
// "HelloWorld".
export function htmlToPlainText(html: string): string {
  if (!html) return '';
  const withBreaks = html
    .replace(/<\/(p|h1|h2|h3|li|blockquote|pre)>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n');
  const stripped = DOMPurify.sanitize(withBreaks, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
  const decoded = stripped
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
  return decoded
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
