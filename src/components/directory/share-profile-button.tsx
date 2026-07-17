'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Registration Phase 2.4 task 5 — the shareable link on /directory/[id].
// `url` is computed server-side (the page component knows the real
// request host and whether this member has a claimed handle), this
// component only handles the two client-only interactions: clipboard and
// opening a new tab.
export function ShareProfileButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be denied/unavailable (e.g. non-HTTPS,
      // permissions) — the URL is still visible/selectable as text, so
      // there's a working fallback without needing a second code path.
    }
  };

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <p className="max-w-full truncate text-xs text-text-secondary" title={url}>
        {url}
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onCopy}>
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? 'Copied' : 'Copy link'}
        </Button>
        <Button type="button" variant="outline" size="sm" render={<a href={url} target="_blank" rel="noopener noreferrer" />}>
          <ExternalLink className="size-3.5" />
          Open
        </Button>
      </div>
    </div>
  );
}
