import type { ReactNode } from 'react';
import { ExternalLink, Phone } from 'lucide-react';

const BTN = 'inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold';

export function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 className="font-heading text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
export function CallLink({ number, label }: { number: string; label?: string }) {
  return (
    <a href={`tel:${number.replace(/[^+\d]/g, '')}`} className={`${BTN} bg-gold text-gold-foreground`}>
      <Phone className="size-4 shrink-0" aria-hidden="true" /> <span>{label ? `${label}: ` : ''}<span dir="ltr">{number}</span></span>
    </a>
  );
}
export function OfficialLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${BTN} border border-border text-gold`}>
      {children} <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
    </a>
  );
}
export const Actions = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap gap-2">{children}</div>;
