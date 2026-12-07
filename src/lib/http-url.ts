import { z } from 'zod';

// Only http(s) URLs may be stored in user-supplied link fields (job apply
// URL, event ticket link, business website, ...). `new URL()` accepts any
// scheme, so `z.string().url()` lets `javascript:`, `data:`, `file:` etc.
// through — those end up in an href on the public page.
export function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const HTTP_URL_ERROR = 'Enter a link that starts with http:// or https://.';

// Zod schema for a required-or-optional link field: trims, caps length,
// then enforces the http/https allow-list. Chain `.optional()` /
// `.nullable()` on the result as needed.
export const httpUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine(isHttpUrl, { message: HTTP_URL_ERROR });
