'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShieldAlert, X } from 'lucide-react';

export function ForbiddenBanner() {
  const searchParams = useSearchParams();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || searchParams.get('error') !== 'forbidden') return null;

  return (
    <div className="flex items-center justify-center gap-2 border-b border-error/20 bg-error/10 px-4 py-2 text-center text-sm text-error">
      <ShieldAlert className="size-4 shrink-0" />
      <span>You don&apos;t have permission to access that page.</span>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => setDismissed(true)}
        className="rounded-full p-0.5 hover:bg-error/10"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
