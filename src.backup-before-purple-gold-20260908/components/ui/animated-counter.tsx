'use client';

import { useEffect, useRef, useState } from 'react';

const TWEEN_MS = 500;

// Animations & Real-time Phase 1 — dependency-free count-up. No new
// animation library: a plain `requestAnimationFrame` tween from the
// previously-displayed value to the new one, eased with a simple
// ease-out curve. Only animates on genuine value changes (the initial
// mount renders the starting value immediately, no animate-from-zero
// on first paint).
export function AnimatedCounter({ value, className }: { value: number; className?: string }) {
  const [displayed, setDisplayed] = useState(value);
  const fromRef = useRef(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const from = fromRef.current;
    if (from === value) return;

    const start = performance.now();
    const animate = (now: number) => {
      const progress = Math.min(1, (now - start) / TWEEN_MS);
      const eased = 1 - (1 - progress) * (1 - progress);
      const current = Math.round(from + (value - from) * eased);
      setDisplayed(current);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        fromRef.current = value;
      }
    };
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [value]);

  return <span className={className}>{displayed.toLocaleString()}</span>;
}
