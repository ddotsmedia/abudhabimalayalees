import type { Metadata } from 'next';
import { WifiOff } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

// PWA & Rich Text Phase 3 — the real offline fallback `public/sw.js`
// serves for a failed navigation (see that file's own `fetch` handler:
// `catch(() => caches.match('/offline'))`). Same plain, static
// SiteHeader/SiteFooter shell as `not-found.tsx` — deliberately no data
// fetching of any kind (a page rendered specifically because the
// network is unreachable can't depend on a live tRPC call to render
// correctly). `robots: noindex` since this is never a real destination
// a search engine or a real link should ever point at.
export const metadata: Metadata = {
  title: 'You’re offline — Abu Dhabi Malayalees',
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-background px-4 py-24 text-center">
        <WifiOff className="size-10 text-text-secondary" strokeWidth={1.5} />
        <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">You’re offline</h1>
        <p className="max-w-md text-text-secondary">
          This page isn’t available without an internet connection. Pages and images you’ve already visited may still work — reconnect and try again.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
