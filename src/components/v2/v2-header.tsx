'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BedDouble, BriefcaseBusiness, CalendarDays, Flag, Globe, Handshake, Heart, Lightbulb, HeartPulse, House, IdCard, Images, Info, LayoutGrid,
  LogOut, Mail, MessageCircle, Phone, Newspaper, Plane, Search, ShoppingBag, Store, Users, UsersRound, X, MessagesSquare, Megaphone, type LucideIcon,
} from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { AccountMenu, accountLinks, useSignOut } from '@/components/auth/account-menu';
import { NotificationBell } from '@/components/notifications/notification-bell';
import { NotificationToastLayer } from '@/components/notifications/notification-toast-layer';
import { PresenceHeartbeat } from '@/components/presence-heartbeat';
import { BrandTile } from '@/components/v2/v2-brand';
import { v2FontVars } from '@/components/v2/fonts';

const NAV = [
  { label: 'Community', href: '/community' },
  { label: 'Network', href: '/network' },
  { label: 'Events', href: '/events' },
  { label: 'Jobs', href: '/jobs' },
  { label: 'Businesses', href: '/business-directory' },
  { label: 'Healthcare', href: '/healthcare' },
];
/** Every public page, in groups. Add a new page here and it shows on computers and phones. */
const GROUPS: { label: string; tone: string; items: { label: string; href: string; icon: LucideIcon }[] }[] = [
  { label: 'Community', tone: 'bg-[#e6eeff] text-[#1f4fd8]', items: [
    { label: 'Community', href: '/community', icon: Users },
    { label: 'Ask a question', href: '/ask', icon: MessagesSquare },
    { label: 'Notices', href: '/notices', icon: Megaphone },
    { label: 'Events', href: '/events', icon: CalendarDays },
    { label: 'Associations', href: '/associations', icon: Flag },
    { label: 'News', href: '/news', icon: Newspaper },
    { label: 'Gallery', href: '/gallery', icon: Images },
  ] },
  { label: 'Work and trade', tone: 'bg-[#e3f4ea] text-[#0b6b3a]', items: [
    { label: 'Professional Network', href: '/network', icon: UsersRound },
    { label: 'Jobs', href: '/jobs', icon: BriefcaseBusiness },
    { label: 'Businesses', href: '/business-directory', icon: Store },
    { label: 'Classifieds', href: '/classifieds', icon: ShoppingBag },
    { label: 'Rooms for rent', href: '/rooms', icon: BedDouble },
  ] },
  { label: 'Help', tone: 'bg-[#fdeae2] text-[#a33a12]', items: [
    { label: 'Healthcare', href: '/healthcare', icon: HeartPulse },
    { label: 'NORKA help', href: '/norka', icon: Globe },
    { label: 'Info Hub', href: '/info', icon: Info },
    { label: 'Travel to Kerala', href: '/travel', icon: Plane },
  ] },
  { label: 'Member benefits', tone: 'bg-[#fff3d1] text-[#7a5200]', items: [
    { label: 'LLH Privilege Card', href: '/adm-llh-privilege-card', icon: IdCard },
    { label: 'Support partners', href: '/partners', icon: Handshake },
  ] },
  { label: 'About', tone: 'bg-[#ece9fb] text-[#4a3d8f]', items: [
    { label: 'About us', href: '/about', icon: Heart },
    { label: 'Suggestions', href: '/suggestions', icon: Lightbulb },
    { label: 'Contact', href: '/contact', icon: Mail },
  ] },
];
// Public pages that are not in the menu, named here for their breadcrumb.
const UNLISTED = [
  { label: 'Group registration', href: '/adm-group-registration' },
  { label: 'Membership', href: '/membership' },
  { label: 'Register an organisation', href: '/register-organisation' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
];
const BOTTOM = [
  { label: 'Home', href: '/', icon: House },
  { label: 'Events', href: '/events', icon: CalendarDays },
  { label: 'Jobs', href: '/jobs', icon: BriefcaseBusiness },
  { label: 'LLH card', href: '/adm-llh-privilege-card', icon: IdCard },
];

const FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';

export function V2Header() {
  const pathname = usePathname();
  // Tells search engines where a main page sits: Home, then the page.
  const here = pathname === '/' ? undefined : [...GROUPS.flatMap((g) => g.items), ...UNLISTED].find((i) => i.href === pathname);
  const crumbs = here && JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ name: 'Home', path: '/' }, { name: here.label, path: here.href }].map((c, n) => ({ '@type': 'ListItem', position: n + 1, name: c.name, item: `https://abudhabimalayalees.com${c.path}` })) });
  const { data: session } = authClient.useSession();
  const { signOut, busy, label: signOutLabel } = useSignOut();
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const menuBtn = useRef<HTMLButtonElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const panelBtn = useRef<HTMLButtonElement | null>(null);
  const drawer = useRef<HTMLDivElement | null>(null);
  const active = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));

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

  // computer panel open: Esc or a press outside closes it
  useEffect(() => {
    if (!more) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMore(false);
      panelBtn.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !panelBtn.current?.contains(t)) setMore(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [more]);

  // route change closes the phone menu and the computer panel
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

  // The main thing visitors come for, so it is always on screen: a button in the header, and first in the phone menu.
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
    <header className={`${v2FontVars} relative border-b border-v2-line bg-white text-v2-ink`}>
      {crumbs && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: crumbs }} />}
      <div className="bg-[#0b6b3a] text-white">
        <div className="mx-auto flex flex-wrap items-center justify-center gap-x-3 px-3 sm:gap-x-6">
          <a href="tel:+971558984588" className="flex min-h-11 items-center gap-1.5 text-sm font-semibold whitespace-nowrap hover:underline sm:text-[15px]">
            <Phone className="size-[18px]" aria-hidden="true" /> Call: +971 55 898 4588
          </a>
          <a href="/api/whatsapp-group" target="_blank" rel="noopener noreferrer nofollow" className="my-1.5 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold whitespace-nowrap text-[#0b6b3a] hover:bg-[#e3f5ea] sm:text-[15px]">
            <MessageCircle className="size-[18px]" aria-hidden="true" /> Join WhatsApp group
          </a>
        </div>
      </div>
      {/* phone and tablet (<1024px): logo, search, join; the pages are in the bottom bar */}
      <div className="v2-wrap flex min-h-[64px] items-center justify-between gap-2 max-sm:px-4 lg:hidden">
        {logo}
        <div className="flex items-center gap-1">
          <Link href="/search" aria-label="Search" className={`grid size-11 place-items-center rounded-[10px] text-v2-ink ${user ? '' : 'max-[339px]:hidden'}`}>
            <Search className="size-[22px]" aria-hidden="true" />
          </Link>
          {user ? <NotificationBell /> : joinGroup}
        </div>
      </div>

      {/* desktop */}
      <div className="v2-wrap hidden min-h-[76px] items-center gap-5 lg:flex xl:gap-8">
        {logo}
        <nav aria-label="Main" className="flex flex-1 items-center gap-4 text-sm xl:gap-6 xl:text-[15px] font-medium whitespace-nowrap">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? 'page' : undefined} className={`inline-flex min-h-11 items-center border-b-2 ${n.href === '/healthcare' ? 'max-xl:hidden' : ''} ${active(n.href) ? 'border-v2-brand text-v2-brand' : 'border-transparent text-v2-ink hover:text-v2-brand'}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2.5">
          <Link href="/search" aria-label="Search" className="grid size-11 place-items-center rounded-[10px] hover:bg-v2-ground">
            <Search className="size-5" aria-hidden="true" />
          </Link>
          {user && <NotificationBell />}
          <button ref={panelBtn} type="button" aria-expanded={more} aria-controls="v2-pages" onClick={() => setMore((v) => !v)} className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[#e6eeff] px-4 text-sm font-semibold whitespace-nowrap text-v2-brand hover:bg-[#d6e2ff]">
            {more ? <X className="size-[18px]" aria-hidden="true" /> : <LayoutGrid className="size-[18px]" aria-hidden="true" />} All pages
          </button>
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

      {/* computer: every page, in groups */}
      {more && (
        <div className="absolute inset-x-0 top-full z-40 hidden lg:block">
          <div className="v2-wrap pt-3">
            <nav ref={panel} id="v2-pages" aria-label="All pages" className="grid grid-cols-5 gap-5 rounded-2xl border border-v2-line bg-white p-6 shadow-[0_16px_40px_rgba(4,4,43,0.16)]">
              {GROUPS.map((g) => (
                <div key={g.label}>
                  <p className={`mb-2 text-sm font-semibold ${g.tone} bg-transparent!`}>{g.label}</p>
                  <ul>
                    {g.items.map(({ label, href, icon: Icon }) => (
                      <li key={href}>
                        <Link href={href} onClick={() => setMore(false)} aria-current={active(href) ? 'page' : undefined} className="-mx-2 flex min-h-12 items-center gap-2.5 rounded-xl px-2 text-sm leading-tight font-semibold text-v2-ink hover:bg-v2-ground aria-[current=page]:bg-v2-ground">
                          <span className={`grid size-9 shrink-0 place-items-center rounded-[10px] ${g.tone}`}><Icon className="size-[18px]" aria-hidden="true" /></span> {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* phone: bottom bar. globals.css keeps page content and other bottom bars above it. */}
      <nav aria-label="Main" data-bottom-bar className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-v2-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
        {BOTTOM.map(({ label, href, icon: Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined} className="flex h-[60px] flex-col items-center justify-center gap-1 text-xs font-semibold text-[#3b4566] aria-[current=page]:text-v2-brand">
            <Icon className="size-[22px]" aria-hidden="true" /> {label}
          </Link>
        ))}
        <button ref={menuBtn} type="button" aria-expanded={open} aria-controls="v2-drawer" onClick={() => setOpen(true)} className="flex h-[60px] flex-col items-center justify-center gap-1 text-xs font-semibold text-v2-brand">
          <LayoutGrid className="size-[22px]" aria-hidden="true" /> All pages
        </button>
      </nav>

      {/* phone: every page */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div ref={drawer} id="v2-drawer" role="dialog" aria-modal="true" aria-label="All pages" className={`${v2FontVars} flex h-full flex-col gap-4 overflow-y-auto bg-white px-4 pt-3 pb-8 animate-in slide-in-from-bottom-8 fade-in duration-200 motion-reduce:animate-none`}>
            <div className="flex items-center justify-between">
              <p className="v2-head text-xl font-bold">All pages</p>
              <button type="button" aria-label="Close menu" onClick={close} className="grid size-11 place-items-center rounded-[10px] bg-v2-ground text-v2-ink">
                <X className="size-6" aria-hidden="true" />
              </button>
            </div>
            <Link href="/search" className="flex min-h-12 items-center gap-2.5 rounded-[10px] border border-[#cbd3e3] px-4 text-base text-v2-muted">
              <Search className="size-5" aria-hidden="true" /> Search
            </Link>
            {joinGroup}
            <nav aria-label="All pages" className="flex flex-col gap-4">
              {GROUPS.map((g) => (
                <div key={g.label}>
                  <p className={`mb-1.5 text-sm font-semibold ${g.tone} bg-transparent!`}>{g.label}</p>
                  <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {g.items.map(({ label, href, icon: Icon }) => (
                      <li key={href}>
                        <Link href={href} onClick={() => setOpen(false)} aria-current={active(href) ? 'page' : undefined} className={`flex min-h-12 items-center gap-2 rounded-xl px-3 text-sm leading-tight font-semibold aria-[current=page]:ring-2 aria-[current=page]:ring-current ${g.tone}`}>
                          <Icon className="size-[18px] shrink-0" aria-hidden="true" /> <span className="text-v2-ink">{label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
            {user ? (
              <nav aria-label="My account" className="mt-2 flex flex-col">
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
              <div className="mt-2 flex flex-col gap-2.5">{guestLinks}</div>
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
