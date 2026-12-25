'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, LogOut, Menu, MessageCircle, Search, X } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { AccountMenu, accountLinks, useSignOut } from '@/components/auth/account-menu';
import { NotificationBell } from '@/components/notifications/notification-bell';
import { NotificationToastLayer } from '@/components/notifications/notification-toast-layer';
import { PresenceHeartbeat } from '@/components/presence-heartbeat';
import { BrandTile } from '@/components/v2/v2-brand';
import { v2FontVars } from '@/components/v2/fonts';

const NAV = [
  { label: 'Community', href: '/community' },
  { label: 'Events', href: '/events' },
  { label: 'Jobs', href: '/jobs' },
  { label: 'Businesses', href: '/business-directory' },
  { label: 'Healthcare', href: '/healthcare' },
  { label: 'Info Hub', href: '/info' },
];
const MORE = [
  { label: 'LLH Privilege Card', href: '/adm-llh-privilege-card' },
  { label: 'Member offers', href: '/offers' },
  { label: 'Discount partners', href: '/partners' },
  { label: 'NORKA help', href: '/norka' },
  { label: 'Rooms for rent', href: '/rooms' },
  { label: 'Associations', href: '/associations' },
  { label: 'News', href: '/news' },
  { label: 'Classifieds', href: '/classifieds' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'About us', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

const FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';

export function V2Header() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const { signOut, busy, label: signOutLabel } = useSignOut();
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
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

  // route change closes the drawer and the More menu
  useEffect(() => {
    setOpen(false);
    setMore(false);
  }, [pathname]);

  const user = session?.user;
  const isAdmin = (user as { role?: string } | undefined)?.role === 'admin';
  const guestLinks = (
    <>
      <Link href="/login" className="inline-flex whitespace-nowrap min-h-11 items-center justify-center rounded-[10px] border border-[#cbd3e3] px-[18px] text-sm font-semibold text-v2-ink">
        Log in
      </Link>
      <Link href="/register" className="inline-flex whitespace-nowrap max-xl:lg:hidden min-h-11 items-center justify-center rounded-[10px] bg-v2-brand px-[18px] text-sm font-semibold text-white hover:bg-v2-brand-hover">
        Sign up
      </Link>
    </>
  );

  // The main thing visitors come for, so it is always on screen: a button on desktop, first in the phone menu.
  const joinGroup = (
    <Link href="/adm-group-registration" className="inline-flex min-h-11 items-center justify-center rounded-[10px] bg-v2-gold px-[18px] text-sm font-semibold whitespace-nowrap text-v2-navy hover:brightness-105">
      Join group
    </Link>
  );

  const logo = (
    <Link href="/" className="flex min-h-11 items-center gap-2.5 text-v2-ink">
      <BrandTile />
      <span className="v2-head text-[17px] leading-[1.15] font-bold">Abudhabi<br />Malayalees</span>
    </Link>
  );

  return (
    <header className={`${v2FontVars} border-b border-v2-line bg-white text-v2-ink`}>
      <div className="bg-[#0b6b3a] text-white">
        <a
          href="https://wa.me/971558984588"
          target="_blank"
          rel="noopener noreferrer"
          className="mx-auto flex min-h-11 w-fit items-center justify-center gap-2 px-4 text-[15px] font-semibold hover:underline"
        >
          <MessageCircle className="size-[18px]" aria-hidden="true" /> WhatsApp: +971 55 898 4588
        </a>
      </div>
      {/* mobile (<1024px): logo + search + menu */}
      <div className="v2-wrap flex min-h-[64px] items-center justify-between gap-2 lg:hidden">
        {logo}
        <div className="flex items-center gap-1">
          <Link href="/search" aria-label="Search" className="grid size-11 place-items-center rounded-[10px] text-v2-ink">
            <Search className="size-[22px]" aria-hidden="true" />
          </Link>
          {user && <NotificationBell />}
          <button ref={menuBtn} type="button" aria-label="Open menu" aria-expanded={open} aria-controls="v2-drawer" onClick={() => setOpen(true)} className="grid size-11 place-items-center rounded-[10px] text-v2-ink">
            <Menu className="size-6" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* desktop */}
      <div className="v2-wrap hidden min-h-[76px] items-center gap-5 lg:flex xl:gap-8">
        {logo}
        <nav aria-label="Main" className="flex flex-1 items-center gap-3.5 text-sm xl:gap-6 xl:text-[15px] font-medium whitespace-nowrap">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? 'page' : undefined} className={`inline-flex min-h-11 items-center border-b-2 ${active(n.href) ? 'border-v2-brand text-v2-brand' : 'border-transparent text-v2-ink hover:text-v2-brand'}`}>
              {n.label}
            </Link>
          ))}
          <div className="relative" onKeyDown={(e) => e.key === 'Escape' && setMore(false)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setMore(false)}>
            <button type="button" aria-expanded={more} aria-controls="v2-more" onClick={() => setMore((v) => !v)} className="inline-flex min-h-11 items-center gap-1 text-v2-ink hover:text-v2-brand">
              More <ChevronDown className={`size-4 transition-transform motion-reduce:transition-none ${more ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {more && (
              <div id="v2-more" className="absolute top-full right-0 z-40 mt-2 flex w-60 flex-col rounded-2xl border border-v2-line bg-white p-2 shadow-lg">
                {MORE.map((n) => (
                  <Link key={n.href} href={n.href} className="flex min-h-11 items-center rounded-lg px-3 hover:bg-v2-ground">{n.label}</Link>
                ))}
              </div>
            )}
          </div>
        </nav>
        <div className="flex items-center gap-2.5">
          <Link href="/search" aria-label="Search" className="grid size-11 place-items-center rounded-[10px] hover:bg-v2-ground">
            <Search className="size-5" aria-hidden="true" />
          </Link>
          {user && <NotificationBell />}
          {joinGroup}
          {user ? (
            <AccountMenu name={user.name || user.email} isAdmin={isAdmin} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] bg-v2-brand px-[18px] text-sm font-semibold whitespace-nowrap text-white hover:bg-v2-brand-hover">
              My account
            </AccountMenu>
          ) : (
            guestLinks
          )}
        </div>
      </div>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-v2-navy/60" onClick={close} aria-hidden="true" />
          <div ref={drawer} id="v2-drawer" role="dialog" aria-modal="true" aria-label="Menu" className={`${v2FontVars} absolute right-0 top-0 flex h-full w-[84%] max-w-[340px] flex-col gap-2 overflow-y-auto bg-white p-5 shadow-xl animate-in slide-in-from-right duration-200`}>
            <button type="button" aria-label="Close menu" onClick={close} className="ml-auto grid size-11 place-items-center rounded-[10px] text-v2-ink">
              <X className="size-6" aria-hidden="true" />
            </button>
            {joinGroup}
            <nav aria-label="Main" className="flex flex-col">
              {[...NAV, ...MORE].map((n) => (
                <Link key={n.href} href={n.href} aria-current={active(n.href) ? 'page' : undefined} className={`flex min-h-11 items-center border-b border-v2-line text-base font-medium ${active(n.href) ? 'text-v2-brand' : 'text-v2-ink'}`}>
                  {n.label}
                </Link>
              ))}
            </nav>
            {user ? (
              <nav aria-label="My account" className="mt-4 flex flex-col">
                <p className="truncate text-sm text-v2-muted">{user.name || user.email}</p>
                {accountLinks(isAdmin).map(({ label, href, icon: Icon }) => (
                  <Link key={href} href={href} className="flex min-h-11 items-center gap-2.5 border-b border-v2-line text-base font-medium text-v2-ink">
                    <Icon className="size-[18px]" aria-hidden="true" /> {label}
                  </Link>
                ))}
                <button type="button" disabled={busy} onClick={signOut} className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-[#cbd3e3] px-[18px] text-sm font-semibold text-v2-ink disabled:opacity-60">
                  <LogOut className="size-[18px]" aria-hidden="true" /> {signOutLabel}
                </button>
              </nav>
            ) : (
              <div className="mt-4 flex flex-col gap-2.5">{guestLinks}</div>
            )}
          </div>
        </div>
      )}
      {user && (
        <>
          <NotificationToastLayer />
          <PresenceHeartbeat />
        </>
      )}
    </header>
  );
}
