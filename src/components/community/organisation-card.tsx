import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';

const COLORS = [['#4a3d8f', '#2a2160'], ['#0e6b78', '#083f4d'], ['#0f5f3a', '#0a3d2a'], ['#8a3b12', '#5a230a'], ['#1f4fd8', '#0a2f7c'], ['#9c2a6b', '#5e1741']];
export const organisationColors = (name: string) => COLORS[[...name].reduce((n, c) => n + c.codePointAt(0)!, 0) % COLORS.length];
const words = new Intl.Segmenter('ml', { granularity: 'grapheme' });
/** The first letters of two words. Works for Malayalam, where one letter can be several characters. */
export const initials = (name: string) => name.split(/\s+/).filter((w) => /^\p{L}/u.test(w)).slice(0, 2).map((w) => [...words.segment(w)][0].segment.toUpperCase()).join('');

export function OrganisationCard({ o }: { o: { slug: string; name: string; kind: string; area: string; about: string } }) {
  const [from, to] = organisationColors(o.name);
  return (
    <article data-testid="organisation" className="relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card hover:border-[#1f4fd8]">
      <div className="flex items-center gap-3 p-5 text-white" style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}>
        <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/30 bg-white/15 font-extrabold">{initials(o.name)}</span>
        <h3 className="min-w-0 font-heading text-lg leading-snug font-bold break-words">{o.name}</h3>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium"><span>{o.kind}</span><span className="inline-flex items-center gap-1 text-text-secondary"><MapPin className="size-3.5" aria-hidden="true" /> {o.area}</span></p>
        <p className="line-clamp-3 text-[15px] break-words text-text-secondary">{o.about}</p>
        <Link href={`/associations/${o.slug}`} aria-label={`About ${o.name}`} className="mt-auto inline-flex min-h-11 items-center gap-1 font-semibold text-[#1f4fd8] after:absolute after:inset-0">Page and events <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>
    </article>
  );
}
