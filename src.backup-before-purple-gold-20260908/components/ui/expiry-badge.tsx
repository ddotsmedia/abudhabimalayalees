import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { getExpiryStatus } from '@/lib/date-utils';

// Top 5 Priority Technologies session -- the license/document
// "expiring soon" badge the brief itself names, built on the new
// `getExpiryStatus` (src/lib/date-utils.ts). Same color convention
// this app already uses elsewhere for this exact three-way state
// (text-error / amber / text-success -- see ExtractedDataEditor.tsx's
// own expired/expiringSoon block and references-section.tsx's
// `ExpiresBadge`), just made a single reusable component instead of a
// third hand-rolled copy.
export function ExpiryBadge({
  date,
  warnWithinDays = 30,
  className = '',
}: {
  date: Date | string | null | undefined;
  warnWithinDays?: number;
  className?: string;
}) {
  const { status, label } = getExpiryStatus(date, warnWithinDays);
  if (status === 'unknown') return null;

  const colorClass = status === 'expired' ? 'text-error' : status === 'expiring-soon' ? 'text-amber-600' : 'text-success';
  const Icon = status === 'valid' ? CheckCircle2 : AlertTriangle;

  return (
    <span role={status === 'expired' ? 'alert' : undefined} className={`inline-flex items-center gap-1 text-xs font-medium ${colorClass} ${className}`}>
      <Icon className="size-3.5 shrink-0" />
      {label}
    </span>
  );
}
