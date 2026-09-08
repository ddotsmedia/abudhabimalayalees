import {
  ShieldCheck,
  FileEdit,
  ThumbsUp,
  Users,
  Star,
  Building2,
  Briefcase,
  CalendarDays,
  Trophy,
  HandHeart,
  Rocket,
  BadgeCheck,
  Sparkles,
  Flame,
  Crown,
  Award,
  type LucideIcon,
} from 'lucide-react';

// Profile Enhancement Phase 2.6 — maps `badges.icon` (a plain string
// column, per task 1's own literal spec) to a real lucide-react
// component. Falls back to a generic Award glyph for any icon name not
// in this map, so a future badge added only via `pnpm db:seed:badges`
// (no code deploy) never renders blank.
const ICON_COMPONENTS: Record<string, LucideIcon> = {
  ShieldCheck,
  FileEdit,
  ThumbsUp,
  Users,
  Star,
  Building2,
  Briefcase,
  CalendarDays,
  Trophy,
  HandHeart,
  Rocket,
  BadgeCheck,
  Sparkles,
  Flame,
  Crown,
};

export function BadgeIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICON_COMPONENTS[icon] ?? Award;
  return <Icon className={className} />;
}
