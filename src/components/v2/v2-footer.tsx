import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { v2FontVars } from '@/components/v2/fonts';

const COLS = [
  { title: 'Explore', links: [['Businesses', '/business-directory'], ['Jobs', '/jobs'], ['Events', '/events'], ['Info Hub', '/info'], ['NORKA help', '/norka'], ['Rooms for rent', '/rooms'], ['News', '/news']] },
  { title: 'Community', links: [['Community', '/community'], ['Group registration', '/adm-group-registration'], ['LLH Privilege Card', '/adm-llh-privilege-card'], ['My details', '/my-details'], ['Find my number', '/find-my-number'], ['Privilege cards', '/privilege-cards'], ['Membership', '/membership'], ['Support partners', '/partners'], ['Associations', '/associations'], ['About us', '/about'], ['Suggestions', '/suggestions'], ['Contact', '/contact']] },
  { title: 'Legal', links: [['Privacy policy', '/privacy'], ['Terms of service', '/terms']] },
] as const;

export function V2Footer() {
  return (
    <footer className={`${v2FontVars} bg-v2-navy text-[#c7d0e6]`}>
      <div className="v2-wrap grid grid-cols-2 gap-8 py-12 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="col-span-2 flex flex-col gap-2 lg:col-span-1">
          <Image src="/brand-emblem.webp" alt="" width={150} height={105} className="mb-2 h-auto w-[130px]" />
          <span className="v2-head text-lg font-bold text-white">Abudhabi Malayalees</span>
          <span className="max-w-xs text-sm">Community-run and free for every Malayalee in Abu Dhabi.</span>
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
        <div className="v2-wrap flex flex-col items-center justify-between gap-4 py-5 text-[13px] sm:flex-row">
          <span>© {new Date().getFullYear()} Abudhabi Malayalees</span>
          <a href="https://ddotsmedia.com" target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-3 rounded-full border border-white/20 bg-white/5 py-2 pr-4 pl-3 transition-colors hover:border-v2-gold">
            <Image src="/ddotsmedia-mark.svg" alt="" width={27} height={32} unoptimized className="h-8 w-auto" />
            <span className="flex flex-col leading-tight">
              <span className="text-[11px]">Built &amp; managed by</span>
              <span className="bg-gradient-to-r from-[#38bdf8] via-[#a78bfa] to-[#f472b6] bg-clip-text text-sm font-semibold text-transparent">Ddotsmedia Technologies LLC</span>
            </span>
            <ArrowUpRight className="size-4 text-v2-gold" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
