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

// Top 5 Priority Technologies session — a real bug this session's own
// new `sanitize-html.test.ts` caught: this file's own header comment
// claimed "every sanitized anchor gets rel='noopener noreferrer' forced
// on regardless of what the editor sent," but no such enforcement
// actually existed — `ADD_ATTR: ['target']` only allows the `target`
// attribute through; it doesn't set `rel`. A `target="_blank"` link
// with no (or a stripped) `rel` is a real reverse-tabnabbing vector
// (the opened page gets `window.opener` access back to this site).
// DOMPurify's own `afterSanitizeAttributes` hook is the documented way
// to enforce this — registered once at module load, not per-call.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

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

// Shared by every mutation that accepts an optional `*Html` field
// alongside its existing plain-text field (registerBusiness/
// updateMyBusiness's `description`/`descriptionHtml`, submitReview's
// `reviewText`/`reviewTextHtml`, jobs.create/update's `description`/
// `descriptionHtml`, members.updateOwnProfile's `bio`/`bioHtml`).
// When `htmlInput` is present it's authoritative: sanitized here, and
// the plain value is fully re-derived from it (never a client-supplied
// plain value that could drift from — or be spoofed relative to — the
// actual sanitized HTML). When absent, the caller's existing plain
// value passes through unchanged — full backward compatibility with
// any caller still only sending the plain field.
export function resolveRichTextFields(plainInput: string | null | undefined, htmlInput: string | null | undefined, maxPlainLength: number): { plain: string | null; html: string | null } {
  if (htmlInput === undefined || htmlInput === null || htmlInput.trim() === '') {
    return { plain: plainInput ?? null, html: null };
  }
  const html = sanitizeRichTextHtml(htmlInput);
  const plain = htmlToPlainText(html).slice(0, maxPlainLength);
  return { plain: plain || null, html: html || null };
}
