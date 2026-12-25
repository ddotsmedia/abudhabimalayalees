'use client';

import { useState } from 'react';
import Link from 'next/link';
import { IdCard, Bell, Building2, ChevronDown, LayoutDashboard, LogOut, Settings, ShieldCheck, User, type LucideIcon } from 'lucide-react';
import { forgetMember } from '@/lib/member-number';
import { authClient } from '@/lib/auth-client';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const LINKS: { label: string; href: string; icon: LucideIcon; adminOnly?: boolean }[] = [
  { label: 'Admin panel', href: '/admin', icon: Settings, adminOnly: true },
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'My membership card', href: '/my-card', icon: IdCard },
  { label: 'My organisation', href: '/register-organisation', icon: Building2 },
  { label: 'Profile', href: '/profile', icon: User },
  { label: 'Notifications', href: '/notifications', icon: Bell },
  { label: 'Document Vault', href: '/profile/vault', icon: ShieldCheck },
];
export const accountLinks = (isAdmin: boolean) => LINKS.filter((l) => !l.adminOnly || isAdmin);

/** Ends the session, drops pages saved on this device, then loads the home page fresh so nothing personal stays on screen. */
export function useSignOut() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const signOut = async () => {
    setBusy(true);
    setFailed(false);
    const ok = await authClient.signOut().then((r) => !r.error, () => false);
    if (!ok) {
      setBusy(false);
      setFailed(true);
      return;
    }
    forgetMember();
    if ('caches' in window) {
      const keys = await caches.keys().catch(() => []);
      await Promise.all(keys.filter((k) => k.endsWith('-runtime')).map((k) => caches.delete(k))).catch(() => {});
    }
    window.location.assign('/');
  };
  return { signOut, busy, label: busy ? 'Signing out...' : failed ? 'Could not sign out. Try again' : 'Sign out' };
}

/** Account button on desktop: links to the account pages and Sign out. */
export function AccountMenu({ name, isAdmin, className, children }: { name: string; isAdmin: boolean; className: string; children: React.ReactNode }) {
  const { signOut, busy, label } = useSignOut();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={className}>
        {children}
        <ChevronDown className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {/* the label only works inside a group: without it the whole menu crashes */}
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {accountLinks(isAdmin).map(({ label: text, href, icon: Icon }) => (
            <DropdownMenuItem key={href} render={<Link href={href} />} className="flex min-h-10 items-center gap-2">
              <Icon className="size-4" aria-hidden="true" /> {text}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem closeOnClick={false} disabled={busy} onClick={signOut} className="flex min-h-10 items-center gap-2 text-error">
          <LogOut className="size-4" aria-hidden="true" /> {label}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
