'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Menu, X } from 'lucide-react';
import { Logo } from '@/components/logo';
import { UserMenu } from '@/components/auth/user-menu';
import { ThemeToggle } from '@/components/theme-toggle';
import { NotificationBell } from '@/components/notifications/notification-bell';
import { NotificationToastLayer } from '@/components/notifications/notification-toast-layer';
import { PresenceHeartbeat } from '@/components/presence-heartbeat';
import { useUiVersion } from '@/components/v2/ui-version-context';
import { V2Header } from '@/components/v2/v2-header';
import { GlobalSearchTrigger } from '@/components/search/global-search-autocomplete';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';

const PRIMARY_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Directory', href: '/directory' },
  { label: 'Businesses', href: '/business-directory' },
  { label: 'Industries', href: '/industries' },
  { label: 'Jobs', href: '/jobs' },
  // Expose Business Registration — deliberately last and visually
  // distinct (see the `highlight` flag both nav renders below key off
  // of) from the neighboring "Businesses" link: that one browses the
  // existing directory (/business-directory), this one is the real
  // self-service signup flow (/business-register, Registration Phase
  // 3.1) — different destinations, kept apart to avoid the two reading
  // as duplicates.
  { label: 'For Businesses', href: '/business-register', highlight: true },
];

const MORE_LINKS = [
  { label: 'Group Registration', href: '/adm-group-registration' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'Events', href: '/events' },
  { label: 'News', href: '/news' },
  { label: 'Info Hub', href: '/info' },
  { label: 'Classifieds', href: '/classifieds' },
  { label: 'ADM-LLH Privilege Card', href: '/adm-llh-privilege-card' },
];

// v1/v2 switch: the v1 header below is unchanged
export function SiteHeader() {
  return useUiVersion() === 'v2' ? <V2Header /> : <SiteHeaderV1 />;
}

function SiteHeaderV1() {
  const [open, setOpen] = useState(false);

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {PRIMARY_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                'highlight' in link && link.highlight
                  ? 'text-sm font-semibold text-gold transition-colors hover:text-gold/80'
                  : 'text-sm font-medium text-foreground/80 transition-colors hover:text-gold'
              }
            >
              {link.label}
            </Link>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-1 text-sm font-medium text-foreground/80 outline-none transition-colors hover:text-gold">
              More
              <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {/* Issue #252 — these stay mounted (just hidden) once the
                  dropdown has opened once, so they were part of the same
                  viewport-prefetch burst that crashed headless Chromium
                  on this shared VPS (see site-footer.tsx's comment on
                  the same root cause). Secondary nav, no prefetch. */}
              {MORE_LINKS.map((link) => (
                <DropdownMenuItem key={link.href} render={<Link href={link.href} prefetch={false} />}>
                  {link.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {/* Algolia Search Engine (BLOCKERS.md #248) — this was a dead
              button (no onClick, no href) before this change; now opens
              the real cross-entity autocomplete search overlay. */}
          <GlobalSearchTrigger variant="desktop" />
          <NotificationBell />
          <ThemeToggle />
          <UserMenu />
        </div>

        {/* Engagement Phase 5, re-prompted — kept visible on mobile
            (outside the collapsed hamburger menu) rather than buried
            inside it, unlike search/theme: a red unread dot a
            member can't see until they open the menu defeats the
            point of a bell icon. Session rule "mobile-first". */}
        <div className="flex items-center gap-1 md:hidden">
          <NotificationBell />
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            // SEO Phase 6.2 task 4 -- was size-9 (36px); this is the
            // mobile menu toggle (md:hidden), a real always-visible-on-
            // mobile touch target on every single page.
            className="flex size-12 items-center justify-center rounded-lg text-foreground/80 hover:bg-muted"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-card px-4 pb-4 md:hidden">
          {/* Issue #252 — this whole panel duplicates PRIMARY_LINKS +
              MORE_LINKS (10 links) and mounts fresh every time the
              hamburger opens, adding to the same viewport-prefetch
              burst that crashed headless Chromium on this shared VPS
              (see site-footer.tsx's comment on the same root cause).
              It's a secondary, already-open-menu surface, not the
              primary desktop nav, so prefetch is off here too. */}
          <nav className="flex flex-col gap-1 pt-3">
            {PRIMARY_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                prefetch={false}
                onClick={() => setOpen(false)}
                className={
                  'highlight' in link && link.highlight
                    ? 'rounded-lg px-2 py-2.5 text-sm font-semibold text-gold hover:bg-muted'
                    : 'rounded-lg px-2 py-2.5 text-sm font-medium text-foreground/80 hover:bg-muted hover:text-foreground'
                }
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-border pt-2">
              <div className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-foreground/50">
                More
              </div>
              {MORE_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-2 py-2.5 text-sm font-medium text-foreground/80 hover:bg-muted hover:text-foreground"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </nav>
          <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
            {/* Algolia Search Engine (BLOCKERS.md #248) — same real
                overlay as the desktop trigger above, was also dead
                before this change. */}
            <GlobalSearchTrigger variant="mobile" />
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      )}
    </header>
    {/* Animations & Real-time Phase 1 — both self-gate on their own
        session check (same "small client island" posture as
        NotificationBell right above), rendered once per page here
        rather than duplicated at every call site. */}
    <NotificationToastLayer />
    <PresenceHeartbeat />
    </>
  );
}
