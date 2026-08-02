'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import { Logo } from '@/components/logo';
import { UserMenu } from '@/components/auth/user-menu';
import { LanguageSelector } from '@/components/language-selector';
import { ThemeToggle } from '@/components/theme-toggle';
import { NotificationBell } from '@/components/notifications/notification-bell';
import { NotificationToastLayer } from '@/components/notifications/notification-toast-layer';
import { PresenceHeartbeat } from '@/components/presence-heartbeat';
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
];

const MORE_LINKS = [
  { label: 'Gallery', href: '/gallery' },
  { label: 'Events', href: '/events' },
  { label: 'News', href: '/news' },
  { label: 'Classifieds', href: '/classifieds' },
  { label: 'ADM-LLH Privilege Card', href: '/adm-llh-privilege-card' },
];

export function SiteHeader() {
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
              className="text-sm font-medium text-foreground/80 transition-colors hover:text-gold"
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
              {MORE_LINKS.map((link) => (
                <DropdownMenuItem key={link.href} render={<Link href={link.href} />}>
                  {link.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            aria-label="Search"
            className="flex size-8 items-center justify-center rounded-lg text-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
          >
            <Search className="size-4.5" />
          </button>
          <NotificationBell />
          <ThemeToggle />
          <LanguageSelector />
          <UserMenu />
        </div>

        {/* Engagement Phase 5, re-prompted — kept visible on mobile
            (outside the collapsed hamburger menu) rather than buried
            inside it, unlike search/theme/language: a red unread dot a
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
          <nav className="flex flex-col gap-1 pt-3">
            {PRIMARY_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-2.5 text-sm font-medium text-foreground/80 hover:bg-muted hover:text-foreground"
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
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-2 py-2.5 text-sm font-medium text-foreground/80 hover:bg-muted hover:text-foreground"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </nav>
          <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
            <button
              type="button"
              aria-label="Search"
              // SEO Phase 6.2 task 4 -- was size-9 (36px); this copy of
              // the search button lives inside the mobile expanded menu
              // (the desktop one above, inside `hidden md:flex`, is
              // never mobile-visible and was left alone).
              className="flex size-12 items-center justify-center rounded-lg text-foreground/70 hover:bg-muted"
            >
              <Search className="size-4.5" />
            </button>
            <ThemeToggle />
            <LanguageSelector />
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
