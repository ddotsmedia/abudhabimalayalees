import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { NetworkTabs } from '@/components/network/bits';

export function NetworkShell({ tab, title, intro, children }: { tab: Parameters<typeof NetworkTabs>[0]['current']; title: string; intro: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-white text-[#0f172a]">
        <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
          <NetworkTabs current={tab} />
          <h1 className="mt-4 font-heading text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-[#475569]">{intro}</p>
          {children}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
