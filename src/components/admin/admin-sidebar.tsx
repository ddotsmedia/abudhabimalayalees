'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, Building2, Briefcase, Images, CalendarDays, ClipboardList, Tag, Newspaper, UserPlus, ShieldCheck, Upload, Sparkles, SearchCheck, TrendingDown, BadgeCheck, BarChart3, ScrollText, Mail, FileBarChart, Settings, IdCard, Download, WifiOff } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
  { label: 'Members', href: '/admin/members', icon: Users },
  { label: 'Businesses', href: '/admin/businesses', icon: Building2 },
  { label: 'Featured Businesses', href: '/admin/featured-businesses', icon: Sparkles },
  { label: 'Jobs', href: '/admin/jobs', icon: Briefcase },
  // Dynamic Profession/Role Management — admin CRUD for the
  // registration-time profession picker (see admin.ts's professions
  // procedures and role-selection-step.tsx's own live fetch).
  { label: 'Professions', href: '/admin/professions', icon: IdCard },
  { label: 'Gallery', href: '/admin/gallery', icon: Images },
  { label: 'Events', href: '/admin/events', icon: CalendarDays },
  { label: 'LLH Registrations', href: '/admin/llh-registrations', icon: ClipboardList },
  { label: 'ADM Group Registrations', href: '/admin/adm-group-registrations', icon: UserPlus },
  { label: 'Classifieds', href: '/admin/classifieds', icon: Tag },
  { label: 'News', href: '/admin/news', icon: Newspaper },
  { label: 'Vault Audit', href: '/admin/vault-audit', icon: ShieldCheck },
  // Advanced Security Phase 4.1 — member identity verification queue.
  { label: 'Verifications', href: '/admin/verifications', icon: BadgeCheck },
  // Profile Enhancement Phase 1.5 task 4.
  { label: 'Churn Risk', href: '/admin/churn-risk', icon: TrendingDown },
  // SEO Phase 4.1 task 2 — NAP consistency audit.
  { label: 'SEO Audit', href: '/admin/seo-audit', icon: SearchCheck },
  // PWA & Rich Text Phase 3 — real install/offline-usage stats.
  { label: 'PWA Install Stats', href: '/admin/pwa/install-stats', icon: Download },
  { label: 'PWA Offline Usage', href: '/admin/pwa/offline-usage', icon: WifiOff },
  { label: 'Bulk Import', href: '/admin/import', icon: Upload },
  { label: 'Audit Log', href: '/admin/audit-log', icon: ScrollText },
  { label: 'Email Campaigns', href: '/admin/email', icon: Mail },
  { label: 'Reports', href: '/admin/reports', icon: FileBarChart },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <nav
      className="flex shrink-0 gap-1 overflow-x-auto border-b border-border bg-card px-3 py-2 sm:sticky sm:top-0 sm:h-screen sm:w-56 sm:flex-col sm:gap-0.5 sm:overflow-visible sm:border-r sm:border-b-0 sm:p-4"
      aria-label="Admin navigation"
    >
      <p className="hidden px-2 pb-3 font-heading text-sm font-semibold text-foreground sm:block">
        Admin Panel
      </p>
      {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
        const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              active ? 'bg-gold/10 text-gold' : 'text-foreground/80 hover:bg-muted hover:text-foreground'
            }`}
          >
            <Icon className="size-4" strokeWidth={1.75} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
