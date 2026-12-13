import { BarChart3, Users, Building2, Briefcase, Images, CalendarDays, ClipboardList, Tag, Newspaper, BookOpen, UserPlus, ShieldCheck, Upload, Sparkles, SearchCheck, TrendingDown, BadgeCheck, ScrollText, Mail, FileBarChart, Settings, IdCard, Download, WifiOff, type LucideIcon } from 'lucide-react';

export type AdminNavGroup = 'Overview' | 'Community' | 'Content' | 'Operations' | 'Insights' | 'System';
export type AdminNavItem = { label: string; href: string; icon: LucideIcon; group: AdminNavGroup };

// Admin Panel Upgrade V2 — extracted from admin-sidebar.tsx's own
// NAV_ITEMS so the sidebar and the new command palette render off one
// shared list instead of two copies that could drift.
// Visual refresh — each item now carries a `group` so the sidebar can
// render labelled sections. Order within the array is preserved.
export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { label: 'Dashboard', href: '/admin', icon: BarChart3, group: 'Overview' },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart3, group: 'Overview' },
  { label: 'Members', href: '/admin/members', icon: Users, group: 'Community' },
  { label: 'Businesses', href: '/admin/businesses', icon: Building2, group: 'Community' },
  { label: 'Featured Businesses', href: '/admin/featured-businesses', icon: Sparkles, group: 'Community' },
  { label: 'Jobs', href: '/admin/jobs', icon: Briefcase, group: 'Community' },
  // Dynamic Profession/Role Management — admin CRUD for the
  // registration-time profession picker (see admin.ts's professions
  // procedures and role-selection-step.tsx's own live fetch).
  { label: 'Professions', href: '/admin/professions', icon: IdCard, group: 'Community' },
  { label: 'Gallery', href: '/admin/gallery', icon: Images, group: 'Content' },
  { label: 'Events', href: '/admin/events', icon: CalendarDays, group: 'Content' },
  { label: 'News', href: '/admin/news', icon: Newspaper, group: 'Content' },
  { label: 'Info Hub', href: '/admin/info', icon: BookOpen, group: 'Content' },
  { label: 'Classifieds', href: '/admin/classifieds', icon: Tag, group: 'Content' },
  { label: 'LLH Registrations', href: '/admin/llh-registrations', icon: ClipboardList, group: 'Operations' },
  { label: 'ADM Group Registrations', href: '/admin/adm-group-registrations', icon: UserPlus, group: 'Operations' },
  // Advanced Security Phase 4.1 — member identity verification queue.
  { label: 'Verifications', href: '/admin/verifications', icon: BadgeCheck, group: 'Operations' },
  { label: 'Bulk Import', href: '/admin/import', icon: Upload, group: 'Operations' },
  { label: 'Email Campaigns', href: '/admin/email', icon: Mail, group: 'Operations' },
  // Profile Enhancement Phase 1.5 task 4.
  { label: 'Churn Risk', href: '/admin/churn-risk', icon: TrendingDown, group: 'Insights' },
  // SEO Phase 4.1 task 2 — NAP consistency audit.
  { label: 'SEO Audit', href: '/admin/seo-audit', icon: SearchCheck, group: 'Insights' },
  // PWA & Rich Text Phase 3 — real install/offline-usage stats.
  { label: 'PWA Install Stats', href: '/admin/pwa/install-stats', icon: Download, group: 'Insights' },
  { label: 'PWA Offline Usage', href: '/admin/pwa/offline-usage', icon: WifiOff, group: 'Insights' },
  { label: 'Reports', href: '/admin/reports', icon: FileBarChart, group: 'Insights' },
  { label: 'Vault Audit', href: '/admin/vault-audit', icon: ShieldCheck, group: 'System' },
  { label: 'Audit Log', href: '/admin/audit-log', icon: ScrollText, group: 'System' },
  { label: 'Settings', href: '/admin/settings', icon: Settings, group: 'System' },
];

export const ADMIN_NAV_GROUP_ORDER: AdminNavGroup[] = ['Overview', 'Community', 'Content', 'Operations', 'Insights', 'System'];
