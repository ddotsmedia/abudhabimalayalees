// Registration Phase 7.4 task 3 — "6-card carousel." A plain horizontally
// scrolling flex row with scroll-snap, not a JS carousel library — this
// codebase has no such dependency anywhere, and native CSS scroll-snap
// gives the same "swipe through cards" UX on mobile (this app's own
// "mobile-first" standing rule) without one. Each child is expected to
// be a fixed-width card; this component only owns the scroll container.
export function CardCarousel({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0" style={{ scrollbarWidth: 'thin' }}>
      {children}
    </div>
  );
}
