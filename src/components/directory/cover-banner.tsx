import Image from 'next/image';

// Registration Phase 6.2 task 3/4 — shared hero banner for
// /directory/[id] and /business-directory/[id]. Falls back to a
// gold-gradient placeholder when no cover is set — this codebase's real
// design system (src/app/globals.css) only ever defines a gold/
// gold-secondary brand pair, not the "gold/teal theme" the brief
// mentions (no teal token exists anywhere), so the fallback is a
// gold-to-gold-secondary gradient rather than introducing an unreviewed
// third brand color. See BLOCKERS.md.
export function CoverBanner({
  coverImageUrl,
  coverImageAttribution,
  alt,
}: {
  coverImageUrl: string | null;
  coverImageAttribution: string | null;
  alt: string;
}) {
  return (
    <div className="relative mt-6 h-32 w-full overflow-hidden rounded-lg sm:h-48">
      {coverImageUrl ? (
        // Optimization Phase 2 — this is the LCP element on both
        // /directory/[id] and /business-directory/[id] (the first
        // large content painted), so it gets `priority` rather than
        // lazy-loading like the rest of this phase's targets.
        <Image src={coverImageUrl} alt={alt} fill priority sizes="100vw" className="object-cover" />
      ) : (
        <div className="size-full bg-gradient-to-br from-gold to-gold-secondary" />
      )}
      {coverImageUrl && coverImageAttribution && (
        <span className="absolute right-2 bottom-2 rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white">
          {coverImageAttribution}
        </span>
      )}
    </div>
  );
}
