import { PersonalityIcon } from '@/components/profile/personality-icon';
import { buildPersonalityTypeTitle } from '@/lib/personality/labels';
import type { WorkStyle, CommunicationStyle } from '@/lib/personality/questions';

// Profile Enhancement Phase 2.4 task 6 — "show personality badge (e.g.
// 'Innovative Leader') if quiz completed," same minimal gold-pill shape
// as VerificationBadges/the career-level badge right next to it on this
// page, not a second, differently-styled badge system.
export function PersonalityBadge({ workStyle, communicationStyle }: { workStyle: WorkStyle; communicationStyle: CommunicationStyle }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-gold/10 px-2 py-0.5 text-xs font-medium text-foreground/90">
      <PersonalityIcon workStyle={workStyle} className="size-3.5 text-gold" />
      {buildPersonalityTypeTitle(workStyle, communicationStyle)}
    </span>
  );
}
