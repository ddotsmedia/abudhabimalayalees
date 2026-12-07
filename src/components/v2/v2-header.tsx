'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, X } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { v2FontVars } from '@/components/v2/fonts';

const NAV = [
  { label: 'Directory', href: '/directory' },
  { label: 'Healthcare', href: '/healthcare' },
  { label: 'Businesses', href: '/business-directory' },
  { label: 'Jobs', href: '/jobs' },
  { label: 'Events', href: '/events' },
  { label: 'News', href: '/news' },
  { label: 'Classifieds', href: '/classifieds' },
  { label: 'Community', href: '/about' },
];

const FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';

export function V2Header() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement | null>(null);
  const drawer = useRef<HTMLDivElement | null>(null);
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const close = useCallback(() => {
    setOpen(false);
    menuBtn.current?.focus();
  }, []);

  // drawer open: lock body scroll, Esc closes, Tab is trapped inside, focus moves in
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawer.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        return;
      }
      if (e.key !== 'Tab' || !drawer.current) return;
      const els = [...drawer.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (els.length === 0) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  // route change closes the drawer
  useEffect(() => setOpen(false), [pathname]);

  const authLinks = session ? (
    <Link href="/dashboard" className="inline-flex min-h-11 items-center justify-center rounded-[10px] bg-v2-brand px-[18px] text-sm font-semibold text-white hover:bg-v2-brand-hover">
      My account
    </Link>
  ) : (
    <>
      <Link href="/login" className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-[#cbd3e3] px-[18px] text-sm font-semibold text-v2-ink">
        Log in
      </Link>
      <Link href="/register" className="inline-flex min-h-11 items-center justify-center rounded-[10px] bg-v2-brand px-[18px] text-sm font-semibold text-white hover:bg-v2-brand-hover">
        Join the community
      </Link>
    </>
  );

  const logo = (
    <Link href="/" className="flex min-h-11 items-center gap-2.5 text-v2-ink">
      <span className="v2-head grid size-10 place-items-center rounded-xl bg-v2-brand text-base font-extrabold text-white">AM</span>
      <span className="v2-head text-lg font-bold">Abu Dhabi Malayalees</span>
    </Link>
  );

  return (
    <header className={`${v2FontVars} border-b border-v2-line bg-white text-v2-ink`}>
      {/* mobile (<768px): logo + search + menu */}
      <div className="v2-wrap flex min-h-[64px] items-center justify-between gap-2 md:hidden">
        {logo}
        <div className="flex items-center gap-1">
          <Link href="/search" aria-label="Search" className="grid size-11 place-items-center rounded-[10px] text-v2-ink">
            <Search className="size-[22px]" aria-hidden="true" />
          </Link>
          <button ref={menuBtn} type="button" aria-label="Open menu" aria-expanded={open} aria-controls="v2-drawer" onClick={() => setOpen(true)} className="grid size-11 place-items-center rounded-[10px] text-v2-ink">
            <Menu className="size-6" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* desktop */}
      <div className="v2-wrap hidden min-h-[72px] flex-wrap items-center gap-x-8 gap-y-2 py-2 md:flex">
        {logo}
        <nav aria-label="Main" className="flex flex-1 flex-wrap gap-x-6 gap-y-0 text-[15px] font-medium">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? 'page' : undefined} className={`inline-flex min-h-11 items-center border-b-2 ${active(n.href) ? 'border-v2-brand text-v2-brand' : 'border-transparent text-v2-ink hover:text-v2-brand'}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex gap-2.5">{authLinks}</div>
      </div>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-v2-navy/60" onClick={close} aria-hidden="true" />
          <div ref={drawer} id="v2-drawer" role="dialog" aria-modal="true" aria-label="Menu" className={`${v2FontVars} absolute right-0 top-0 flex h-full w-[84%] max-w-[340px] flex-col gap-2 overflow-y-auto bg-white p-5 shadow-xl animate-in slide-in-from-right duration-200`}>
            <button type="button" aria-label="Close menu" onClick={close} className="ml-auto grid size-11 place-items-center rounded-[10px] text-v2-ink">
              <X className="size-6" aria-hidden="true" />
            </button>
            <nav aria-label="Main" className="flex flex-col">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} aria-current={active(n.href) ? 'page' : undefined} className={`flex min-h-11 items-center border-b border-v2-line text-base font-medium ${active(n.href) ? 'text-v2-brand' : 'text-v2-ink'}`}>
                  {n.label}
                </Link>
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2.5">{authLinks}</div>
          </div>
        </div>
      )}
    </header>
  );
}
