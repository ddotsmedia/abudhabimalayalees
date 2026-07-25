import { Briefcase, GraduationCap, BadgeCheck, Trophy, HandHeart, type LucideIcon } from 'lucide-react';
import { TIMELINE_TYPE_ICON_NAMES, type TimelineEntryType } from '@/lib/timeline-labels';

const ICON_COMPONENTS: Record<string, LucideIcon> = { Briefcase, GraduationCap, BadgeCheck, Trophy, HandHeart };

export function TimelineIcon({ type, className }: { type: TimelineEntryType; className?: string }) {
  const Icon = ICON_COMPONENTS[TIMELINE_TYPE_ICON_NAMES[type]] ?? Briefcase;
  return <Icon className={className} />;
}
