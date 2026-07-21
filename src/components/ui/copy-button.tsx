'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Business Directory Phase 11.2 task 4 -- "each contact field has
// 'Copy' button." Generic and reusable (not contact-card-specific) so
// any future field-level copy affordance elsewhere in this app can
// reuse it too. Same Check/Copy toggle + 2s reset + silent-catch
// pattern as `ShareProfileButton` (Registration Phase 2.4) -- reused
// deliberately, not reinvented, since that component already solved
// the same "Clipboard API can be denied/unavailable" problem.
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be denied/unavailable -- the value is still
      // visible/selectable as text next to this button either way.
    }
  };

  return (
    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Copy ${label}`} onClick={onCopy}>
      {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
    </Button>
  );
}
