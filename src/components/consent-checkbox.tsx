import type { ReactNode } from 'react';
import Link from 'next/link';

/** Privacy consent for forms that collect personal data. Linked to /privacy; the form must block submit until ticked. */
export function ConsentCheckbox({ id, checked, onChange, error, purpose, children }: { id: string; checked: boolean; onChange: (v: boolean) => void; error?: string | null; purpose?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex min-h-11 items-start gap-3 text-sm text-text-secondary">
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className="mt-0.5 size-5 shrink-0" />
        <span>
          {children ?? (
            <>
              I agree to the <Link href="/privacy" target="_blank" className="underline hover:text-gold">Privacy Policy</Link> and to my details being used {purpose}.
            </>
          )}
        </span>
      </label>
      {error && <p id={`${id}-err`} role="alert" className="text-sm text-error">{error}</p>}
    </div>
  );
}
