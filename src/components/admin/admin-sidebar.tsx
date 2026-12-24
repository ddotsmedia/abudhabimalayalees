'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, ExternalLink, Menu, Search, X } from 'lucide-react';
import { AccountMenu } from '@/components/auth/account-menu';
import { BrandTile } from '@/components/v2/v2-brand';
import { trpc } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';
import { ADMIN_NAV_CLOSED_GROUPS, ADMIN_NAV_GROUP_ORDER, ADMIN_NAV_ITEMS, type AdminNavItem } from '@/lib/admin-nav';

export const OPEN_ADMIN_SEARCH = 'admin:open-search';
const openSearch = () => document.dispatchEvent(new Event(OPEN_ADMIN_SEARCH));

const useIsActive = () => {
  const pathname = usePathname();
  return (href: string) => (href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`));
};

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const isActive = useIsActive();
  const { data: pending } = trpc.adminDashboard.pending.useQuery(undefined, { staleTime: 60_000 });

  const renderItem = ({ label, href, icon: Icon, pending: key }: AdminNavItem) => {
    const active = isActive(href);
    const waiting = key ? (pending?.[key] ?? 0) : 0;
    return (
      <Link
        key={href}
        href={href}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-v2-gold',
          active ? 'bg-white text-v2-navy' : 'text-[#c7d0e6] hover:bg-white/10 hover:text-white'
        )}
      >
        <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="flex-1 truncate">{label}</span>
        {waiting > 0 && (
          <span className="rounded-full bg-v2-gold px-2 py-0.5 text-xs leading-4 font-bold text-v2-navy">
            {waiting}
            <span className="sr-only"> waiting</span>
          </span>
        )}
      </Link>
    );
  };

  return (
    <nav aria-label="Admin" className="flex flex-col gap-5">
      {ADMIN_NAV_GROUP_ORDER.map((group) => {
        const items = ADMIN_NAV_ITEMS.filter((i) => i.group === group);
        const title = 'px-3 text-xs font-semibold text-[#9fb0d6]';
        if (!ADMIN_NAV_CLOSED_GROUPS.includes(group)) {
          return (
            <div key={group} className="flex flex-col gap-0.5">
              <p className={cn(title, 'pb-1')}>{group}</p>
              {items.map(renderItem)}
            </div>
          );
        }
        return (
          <details key={group} open={items.some((i) => isActive(i.href)) || undefined} className="group/nav">
            <summary className={cn(title, 'flex min-h-8 cursor-pointer list-none items-center justify-between rounded-lg outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-v2-gold [&::-webkit-details-marker]:hidden')}>
              {group}
              <ChevronDown className="size-4 transition-transform group-open/nav:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
            </summary>
            <div className="mt-1 flex flex-col gap-0.5">{items.map(renderItem)}</div>
          </details>
        );
      })}
    </nav>
  );
}

const Brand = () => (
  <Link href="/admin" className="flex items-center gap-3 rounded-lg text-white outline-none focus-visible:ring-2 focus-visible:ring-v2-gold">
    <BrandTile className="size-10 ring-1 ring-white/20" />
    <span className="leading-tight">
      <span className="block font-heading text-[15px] font-bold">Abu Dhabi Malayalees</span>
      <span className="block text-xs text-[#9fb0d6]">Admin panel</span>
    </span>
  </Link>
);

/** Side menu on desktop. */
export function AdminSidebar() {
  return (
    <div className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 overflow-y-auto bg-v2-navy p-4 [scrollbar-color:#33436f_transparent] [scrollbar-width:thin] lg:flex">
      <Brand />
      <NavLinks />
    </div>
  );
}

/** Top bar on every admin page; on small screens it also opens the menu. */
export function AdminTopbar({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-card px-4 sm:px-6">
      <button type="button" aria-label="Open menu" onClick={() => setOpen(true)} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-muted lg:hidden">
        <Menu className="size-6" aria-hidden="true" />
      </button>
      <button type="button" onClick={openSearch} className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm text-text-secondary hover:border-[#9fb0d6] sm:max-w-sm">
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <span className="truncate">Find a page</span>
        <kbd className="ml-auto hidden rounded border border-border bg-card px-1.5 font-sans text-xs sm:block">Ctrl K</kbd>
      </button>
      <div className="ml-auto flex shrink-0 items-center gap-3">
        <Link href="/" target="_blank" className="hidden min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-foreground hover:bg-muted sm:inline-flex">
          View website <ExternalLink className="size-3.5" aria-hidden="true" />
        </Link>
        <AccountMenu name={name || email} isAdmin className="flex min-h-10 items-center gap-2.5 rounded-lg text-left">
          <span className="sr-only">Your account</span>
          <span className="grid size-9 place-items-center rounded-full bg-v2-navy text-sm font-bold text-v2-gold" aria-hidden="true">
            {(name || email).charAt(0).toUpperCase()}
          </span>
          <span className="hidden max-w-40 text-sm leading-tight xl:block">
            <span className="block truncate font-semibold text-foreground">{name}</span>
            <span className="block truncate text-xs text-text-secondary">{email}</span>
          </span>
        </AccountMenu>
      </div>

      <dialog
        ref={dialog}
        aria-label="Admin menu"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        className="m-0 h-dvh max-h-none w-[84%] max-w-[320px] bg-v2-navy p-0 backdrop:bg-v2-navy/60"
      >
        <div className="flex min-h-full flex-col gap-6 p-4">
          <div className="flex items-center justify-between gap-2">
            <Brand />
            <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="grid size-11 shrink-0 place-items-center rounded-lg text-white hover:bg-white/10">
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>
          <NavLinks onNavigate={() => setOpen(false)} />
        </div>
      </dialog>
    </header>
  );
}
