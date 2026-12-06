'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { v2FontVars } from '@/components/v2/fonts';

const NAV = [
  { label: 'Directory', href: '/directory' },
  { label: 'Businesses', href: '/business-directory' },
  { label: 'Jobs', href: '/jobs' },
  { label: 'Events', href: '/events' },
  { label: 'News', href: '/news' },
  { label: 'Classifieds', href: '/classifieds' },
  { label: 'Community', href: '/about' },
];

export function V2Header() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className={`${v2FontVars} border-b border-v2-line bg-white text-v2-ink`}>
      <div className="v2-wrap flex flex-wrap items-center gap-x-8 gap-y-2 py-2 min-h-[72px]">
        <Link href="/" className="flex items-center gap-2.5 min-h-11 text-v2-ink">
          <span className="v2-head grid size-10 place-items-center rounded-xl bg-v2-brand text-base font-extrabold text-white">AM</span>
          <span className="v2-head text-lg font-bold">Abu Dhabi Malayalees</span>
        </Link>
        <nav aria-label="Main" className="flex flex-1 flex-wrap gap-x-6 gap-y-0 text-[15px] font-medium">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center border-b-2 ${active(n.href) ? 'border-v2-brand text-v2-brand' : 'border-transparent text-v2-ink hover:text-v2-brand'}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex gap-2.5">
          {session ? (
            <Link href="/dashboard" className="inline-flex min-h-11 items-center rounded-[10px] bg-v2-brand px-[18px] text-sm font-semibold text-white hover:bg-v2-brand-hover">
              My account
            </Link>
          ) : (
            <>
              <Link href="/login" className="inline-flex min-h-11 items-center rounded-[10px] border border-[#cbd3e3] px-[18px] text-sm font-semibold text-v2-ink">
                Log in
              </Link>
              <Link href="/register" className="inline-flex min-h-11 items-center rounded-[10px] bg-v2-brand px-[18px] text-sm font-semibold text-white hover:bg-v2-brand-hover">
                Join the community
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
