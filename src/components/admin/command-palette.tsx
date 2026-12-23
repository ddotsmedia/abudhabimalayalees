'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import { Search } from 'lucide-react';
import { ADMIN_NAV_ITEMS } from '@/lib/admin-nav';
import { OPEN_ADMIN_SEARCH } from '@/components/admin/admin-sidebar';

// Admin Panel Upgrade V2 — Cmd+K quick nav across all real admin
// sections, reading the same ADMIN_NAV_ITEMS list AdminSidebar renders
// (one shared source, so the two can never drift). No fuzzy-search
// dependency added — cmdk's own built-in command-score filtering on
// Command.Item's `value` already covers this.
export function AdminCommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    const onOpen = () => setOpen(true); // the search box in the top bar
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener(OPEN_ADMIN_SEARCH, onOpen);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener(OPEN_ADMIN_SEARCH, onOpen);
    };
  }, []);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]" role="presentation">
      <div className="fixed inset-0 bg-foreground/40" onClick={() => setOpen(false)} aria-hidden="true" />
      <Command.Dialog
        open={open}
        onOpenChange={setOpen}
        label="Admin quick navigation"
        className="relative z-10 w-[92vw] max-w-lg overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Search className="size-4 shrink-0 text-text-secondary" strokeWidth={1.75} />
          <Command.Input
            autoFocus
            placeholder="Jump to a section..."
            className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-text-secondary"
          />
          <kbd className="hidden shrink-0 rounded border border-border px-1.5 py-0.5 text-[0.65rem] text-text-secondary sm:block">Esc</kbd>
        </div>
        <Command.List className="max-h-80 overflow-y-auto p-2">
          <Command.Empty className="px-2 py-6 text-center text-sm text-text-secondary">No matching section.</Command.Empty>
          {ADMIN_NAV_ITEMS.map(({ label, href, icon: Icon }) => (
            <Command.Item
              key={href}
              value={label}
              onSelect={() => {
                router.push(href);
                setOpen(false);
              }}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground data-[selected=true]:bg-gold/10 data-[selected=true]:text-gold"
            >
              <Icon className="size-4" strokeWidth={1.75} />
              {label}
            </Command.Item>
          ))}
        </Command.List>
      </Command.Dialog>
    </div>
  );
}
