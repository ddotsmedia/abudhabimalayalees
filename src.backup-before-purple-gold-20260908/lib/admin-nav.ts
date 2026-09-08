import { BarChart3, Users, Building2, Briefcase, Images, CalendarDays, ClipboardList, Tag, Newspaper, UserPlus, ShieldCheck, Upload, Sparkles, SearchCheck, TrendingDown, BadgeCheck, ScrollText, Mail, FileBarChart, Settings, IdCard, Download, WifiOff, type LucideIcon } from 'lucide-react';

export type AdminNavItem = { label: string; href: string; icon: LucideIcon };

// Admin Panel Upgrade V2 — extracted from admin-sidebar.tsx's own
// NAV_ITEMS so the sidebar and the new command palette render off one
// shared list instead of two copies that could drift.
export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { label: 'Dashboard', href: '/admin', icon: BarChart3 },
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
