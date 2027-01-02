'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Top 5 Priority Technologies session -- jobs/[id] and events/[id] had
// zero share affordance at all (confirmed via grep: `ShareProfileButton`
// is mounted only on the member profile page, business-directory/[id]
// has `ProfileQrButton`'s own QR/WhatsApp flow instead). Reuses the
// exact copy-to-clipboard + 2s "Copied" reset pattern
// `ShareProfileButton`/`CopyButton` already established (native
// `navigator.clipboard`, no new dependency -- see this session's
// PROMPTS.md entry for why `copy-to-clipboard`/`react-copy-to-clipboard`
// weren't installed), and additionally tries the real Web Share API
// first where the browser supports it (mobile Safari/Chrome's native
// share sheet) since that's a strictly better experience than a bare
// clipboard copy when it's available.
export function ShareButton({ url, title, text, className = '', iconOnly = false }: { url: string; title: string; text?: string; className?: string; iconOnly?: boolean }) {
  const [copied, setCopied] = useState(false);

  const onShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch {
        // User dismissed the native share sheet, or the share failed --
        // same silent-catch posture as the clipboard fallback below;
        // nothing else useful to do here.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be denied/unavailable (e.g. non-HTTPS,
      // permissions) -- the button just silently does nothing further;
      // same posture as ShareProfileButton/CopyButton.
    }
  };

  return (
    <Button type="button" variant="outline" size="sm" onClick={onShare} className={className} aria-label={iconOnly ? `Share ${title}` : undefined}>
      {copied ? <Check className="size-3.5" /> : <Share2 className="size-3.5" />}
      {iconOnly ? null : copied ? 'Copied' : 'Share'}
    </Button>
  );
}
