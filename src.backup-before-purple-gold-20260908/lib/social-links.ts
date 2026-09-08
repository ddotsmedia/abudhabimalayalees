import { SOCIAL_PLATFORM_VALUES } from '@/server/db/schema/enums';

export type SocialPlatform = (typeof SOCIAL_PLATFORM_VALUES)[number];

export const SOCIAL_PLATFORM_CONFIG: Record<SocialPlatform, { label: string; domains: string[]; example: string }> = {
  instagram: { label: 'Instagram', domains: ['instagram.com'], example: 'https://instagram.com/yourhandle' },
  facebook: { label: 'Facebook', domains: ['facebook.com', 'fb.com'], example: 'https://facebook.com/yourpage' },
  tiktok: { label: 'TikTok', domains: ['tiktok.com'], example: 'https://tiktok.com/@yourhandle' },
  linkedin: { label: 'LinkedIn', domains: ['linkedin.com'], example: 'https://linkedin.com/in/yourname' },
  twitter: { label: 'Twitter / X', domains: ['twitter.com', 'x.com'], example: 'https://twitter.com/yourhandle' },
  youtube: { label: 'YouTube', domains: ['youtube.com', 'youtu.be'], example: 'https://youtube.com/@yourchannel' },
};

// Registration Phase 6.4 task 4 — "URL must match platform domain."
// Shared by both the client (immediate feedback) and the tRPC mutation
// (the real enforcement) so the rule can't drift between the two. Checks
// the parsed hostname against an allowlist rather than a substring/
// `.includes()` test — a naive substring check would pass something like
// `https://evil.example.com/instagram.com`, which a real hostname
// comparison correctly rejects.
export function validateSocialUrl(platform: SocialPlatform, rawUrl: string): { valid: true } | { valid: false; error: string } {
  const cfg = SOCIAL_PLATFORM_CONFIG[platform];

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { valid: false, error: `Enter a full URL, e.g. ${cfg.example}` };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: `Enter a full URL, e.g. ${cfg.example}` };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
  if (!cfg.domains.includes(hostname)) {
    return { valid: false, error: `Must be a ${cfg.label} link, e.g. ${cfg.example}` };
  }

  return { valid: true };
}
