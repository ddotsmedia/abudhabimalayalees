import { FaInstagram, FaFacebook, FaTiktok, FaLinkedin, FaTwitter, FaYoutube } from 'react-icons/fa';
import type { IconType } from 'react-icons';
import type { SocialPlatform } from '@/lib/social-links';

// Registration Phase 6.4 — `react-icons` is a genuinely new dependency
// (like Phase 3.1's tesseract.js) rather than something hand-rolled:
// lucide-react (this app's only other icon set) ships no brand/logo
// icons at all, and hand-drawing 6 recognizable brand marks from memory
// risked broken or unrecognizable SVG paths for something users need to
// actually identify at a glance. `react-icons/fa` alone covers all 6
// platforms this phase needs in one import. See BLOCKERS.md.
export const SOCIAL_ICON_COMPONENTS: Record<SocialPlatform, IconType> = {
  instagram: FaInstagram,
  facebook: FaFacebook,
  tiktok: FaTiktok,
  linkedin: FaLinkedin,
  twitter: FaTwitter,
  youtube: FaYoutube,
};

export function SocialIcon({ platform, className }: { platform: SocialPlatform; className?: string }) {
  const Icon = SOCIAL_ICON_COMPONENTS[platform];
  return <Icon className={className} />;
}
