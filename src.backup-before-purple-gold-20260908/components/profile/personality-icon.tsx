import { Crown, Users, Lightbulb, BarChart3, HeartHandshake, type LucideIcon } from 'lucide-react';
import { WORK_STYLE_ICON_NAMES } from '@/lib/personality/labels';
import type { WorkStyle } from '@/lib/personality/questions';

// Profile Enhancement Phase 2.4 — maps labels.ts's framework-agnostic
// icon name strings to real lucide-react components. Kept as its own
// tiny file (not inline in labels.ts) so that lib stays importable from
// server code without pulling lucide-react into server bundles.
const ICON_COMPONENTS: Record<string, LucideIcon> = { Crown, Users, Lightbulb, BarChart3, HeartHandshake };

export function PersonalityIcon({ workStyle, className }: { workStyle: WorkStyle; className?: string }) {
  const Icon = ICON_COMPONENTS[WORK_STYLE_ICON_NAMES[workStyle]] ?? Users;
  return <Icon className={className} />;
}
