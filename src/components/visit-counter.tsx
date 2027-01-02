'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

export function VisitCounter() {
  const path = usePathname();
  const first = useRef(true);
  useEffect(() => {
    // After the first page, a move is a click inside the website, whatever the browser's referrer says.
    const referrer = first.current ? document.referrer : window.location.origin;
    first.current = false;
    navigator.sendBeacon?.('/api/visit', JSON.stringify({ path, referrer }));
  }, [path]);
  return null;
}
