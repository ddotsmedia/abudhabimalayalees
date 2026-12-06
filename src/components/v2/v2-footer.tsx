import Link from 'next/link';
import { v2FontVars } from '@/components/v2/fonts';

const COLS = [
  { title: 'Explore', links: [['Directory', '/directory'], ['Businesses', '/business-directory'], ['Jobs', '/jobs'], ['Events', '/events'], ['News', '/news']] },
  { title: 'Community', links: [['About us', '/about'], ['Membership', '/membership'], ['Contact', '/contact']] },
  { title: 'Legal', links: [['Privacy policy', '/privacy'], ['Terms of service', '/terms']] },
] as const;

export function V2Footer() {
  return (
    <footer className={`${v2FontVars} bg-v2-navy text-[#c7d0e6]`}>
      <div className="v2-wrap grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-2">
          <span className="v2-head text-lg font-bold text-white">Abu Dhabi Malayalees</span>
          <span className="max-w-xs text-sm">Community-run directory for Malayalees in Abu Dhabi.</span>
        </div>
        {COLS.map((c) => (
          <div key={c.title} className="flex flex-col">
            <b className="mb-1 text-sm text-white">{c.title}</b>
            {c.links.map(([label, href]) => (
              <Link key={href} href={href} className="inline-flex min-h-11 items-center text-sm text-[#c7d0e6] hover:text-white">
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="v2-wrap py-5 text-[13px]">© 2026 Abu Dhabi Malayalees Community · Built &amp; managed by Ddotsmedia Technologies LLC</div>
      </div>
    </footer>
  );
}
