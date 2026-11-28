import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

export function StaticPage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">{title}</h1>
          {intro && <p className="mx-auto mt-2 max-w-2xl text-text-secondary">{intro}</p>}
        </div>
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 text-foreground sm:px-6">{children}</div>
      </main>
      <SiteFooter />
    </>
  );
}
