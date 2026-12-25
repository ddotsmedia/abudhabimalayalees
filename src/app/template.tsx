// Animations & Real-time Phase 1 — "page-level fade transitions."
// Next's own `template.tsx` convention (unlike `layout.tsx`) remounts on
// every navigation, which is exactly the hook point a CSS-only enter
// animation needs — no JS animation library required for a plain
// opacity/translate transition. Uses tw-animate-css's own `animate-in`/
// `fade-in`/`slide-in-from-bottom-1` utilities (already imported in
// globals.css, already used by dropdown-menu.tsx etc.), not a new
// hand-rolled keyframe. Server component (no 'use client' needed —
// nothing here is interactive), so this adds zero client JS.
//
// `flex flex-1 flex-col` (not a plain `<div>`) — layout.tsx's `<body>`
// is itself `flex flex-col`, and every page's own `<main
// className="flex flex-1 flex-col">` relies on being a *direct* flex
// child of body to grow and push the footer to the bottom (checked
// src/app/page.tsx before adding this). This wrapper transparently
// continues that same flex chain instead of introducing a plain block
// box between them, which would have silently broken the sticky footer
// on every page. See BLOCKERS.md #244.
// The fade must not use `transform`: a transformed wrapper moves every
// `position: fixed` element inside it (the phone bottom bar) while it runs.
export default function RootTemplate({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col page-fade">{children}</div>;
}
