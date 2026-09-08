'use client';

import { useEffect, useRef, useState } from 'react';

// Animations & Real-time Phase 1 — "scroll-triggered reveals." A
// hand-rolled `useInView`-equivalent using the native
// IntersectionObserver API directly — genuinely simple to do without a
// dependency, no library needed. Wraps already-loaded server-rendered
// content (this is purely a visual entrance polish, not a loading-state
// fix — SEO Phase 6.1's own skeleton/CLS work already covers the
// loading-state concern for these same homepage sections, not
// duplicated here). Client component boundary only; children are still
// rendered server-side and passed straight through.
export function ScrollReveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // Deterministic `false` on both server and client (no branching on a
  // browser-only API in the initializer — that would read `true` during
  // SSR/Node, `false` in a real browser, and produce a real hydration
  // mismatch on every page). Only ever flipped from inside a callback
  // (the observer's own callback, or the `requestAnimationFrame` below
  // for the no-IntersectionObserver fallback), never synchronously in
  // the effect body itself — this codebase's eslint config rejects that
  // (react-hooks/set-state-in-effect, the same wall LocaleProvider/
  // dark-mode/the career-path checklist hit before).
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // No IntersectionObserver support (very old browsers, or JS-disabled
    // crawlers that still run this effect) — reveal on next frame rather
    // than leaving the content permanently hidden.
    if (typeof IntersectionObserver === 'undefined') {
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`${className ?? ''} transition-all duration-500 ease-out ${visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
      {children}
    </div>
  );
}
