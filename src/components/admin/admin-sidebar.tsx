'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ADMIN_NAV_GROUP_ORDER, ADMIN_NAV_ITEMS, type AdminNavItem } from '@/lib/admin-nav';

// Visual refresh — desktop shows labelled sections with a gold active
// bar; mobile keeps the original single horizontal scroll row (section
// labels hidden there to keep the bar short). Same links and active rule.
export function AdminSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  const renderItem = ({ label, href, icon: Icon }: AdminNavItem) => {
    const active = isActive(href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`relative flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
          active ? 'bg-gold/10 text-gold' : 'text-foreground/80 hover:bg-muted hover:text-foreground'
        }`}
      >
        {active && <span className="absolute inset-y-1.5 left-0 hidden w-0.5 rounded-full bg-gold sm:block" aria-hidden />}
        <Icon className="size-4" strokeWidth={1.75} />
        {label}
      </Link>
    );
  };

  return (
    <nav
      className="flex shrink-0 gap-1 overflow-x-auto border-b border-border bg-card px-3 py-2 sm:sticky sm:top-0 sm:h-screen sm:w-60 sm:flex-col sm:gap-0 sm:overflow-y-auto sm:overflow-x-visible sm:border-r sm:border-b-0 sm:p-4"
      aria-label="Admin navigation"
    >
      <div className="hidden items-center gap-2 px-2 pb-4 sm:flex">
        <span className="flex size-8 items-center justify-center rounded-lg bg-gold/15 font-heading text-sm font-semibold text-gold">AM</span>
        <p className="font-heading text-sm font-semibold text-foreground">Admin Panel</p>
      </div>

      {/* Mobile: flat scrollable row, exactly as before. */}
      <div className="contents sm:hidden">{ADMIN_NAV_ITEMS.map(renderItem)}</div>

      {/* Desktop: grouped sections. */}
      <div className="hidden sm:flex sm:flex-col sm:gap-4">
        {ADMIN_NAV_GROUP_ORDER.map((group) => {
          const items = ADMIN_NAV_ITEMS.filter((i) => i.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group} className="flex flex-col gap-0.5">
              <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-text-secondary uppercase">{group}</p>
              {items.map(renderItem)}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
