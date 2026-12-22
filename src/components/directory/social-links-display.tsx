import { SocialIcon } from '@/components/directory/social-icons';
import { SOCIAL_PLATFORM_CONFIG, type SocialPlatform } from '@/lib/social-links';

// Registration Phase 6.4 task 3 — shared by /directory/[id] and
// /business-directory/[id]. `rel="noopener noreferrer"` alongside
// `target="_blank"` is required here, not optional — an external link
// opened in a new tab that can reach back into `window.opener` is a real
// tabnabbing risk, same standard as every other external link in this
// app (business website links, license issuer links, etc.).
export function SocialLinksDisplay({ links }: { links: { platform: SocialPlatform; profileUrl: string }[] }) {
  if (links.length === 0) return null;

  return (
    <div className="flex items-center justify-center gap-3">
      {links.map((link) => (
        <a
          key={link.platform}
          href={link.profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={SOCIAL_PLATFORM_CONFIG[link.platform].label}
          // SEO Phase 6.2 task 4 -- was size-9 (36px), under the 48px
          // minimum touch-target size; icon stays size-4.
          className="flex size-12 items-center justify-center rounded-full bg-gold/10 text-gold transition-colors hover:bg-gold hover:text-gold-foreground"
        >
          <SocialIcon platform={link.platform} className="size-4" />
        </a>
      ))}
    </div>
  );
}
