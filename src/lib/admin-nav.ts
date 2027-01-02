import { Lightbulb, Handshake, ClipboardCheck, TicketPercent, BarChart3, Users, Building2, Briefcase, Images, CalendarDays, CreditCard, Tag, Newspaper, BookOpen, UserPlus, ShieldCheck, Upload, Sparkles, SearchCheck, TrendingDown, BadgeCheck, ScrollText, Mail, FileBarChart, Settings, IdCard, Download, WifiOff, LayoutDashboard, MessageSquareWarning, FileText, Megaphone, Send, type LucideIcon } from 'lucide-react';

export type AdminNavGroup = 'Overview' | 'Registrations' | 'Community' | 'Content' | 'Tools' | 'Insights' | 'System';
/** Which waiting count (adminDashboard.pending) the menu shows beside the item. */
export type AdminPendingKey = 'group' | 'llh' | 'business' | 'verifications' | 'posts' | 'partners' | 'caseStudies';
export type AdminNavItem = { label: string; href: string; icon: LucideIcon; group: AdminNavGroup; pending?: AdminPendingKey };

// One list for the side menu and the search box, so the two cannot drift. Daily work comes first.
export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard, group: 'Overview' },
  { label: 'Approvals', href: '/admin/approvals', icon: ClipboardCheck, group: 'Overview', pending: 'posts' },
  { label: 'Suggestions', href: '/admin/suggestions', icon: Lightbulb, group: 'Overview' },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart3, group: 'Overview' },

  { label: 'Group Members', href: '/admin/adm-group-registrations', icon: UserPlus, group: 'Registrations', pending: 'group' },
  { label: 'LLH Privilege Card', href: '/admin/llh-registrations', icon: CreditCard, group: 'Registrations', pending: 'llh' },
  { label: 'Invite list', href: '/admin/invites', icon: Send, group: 'Registrations' },
  { label: 'ID Verifications', href: '/admin/verifications', icon: BadgeCheck, group: 'Registrations', pending: 'verifications' },

  { label: 'Website Accounts', href: '/admin/members', icon: Users, group: 'Community' },
  { label: 'Businesses', href: '/admin/businesses', icon: Building2, group: 'Community', pending: 'business' },
  { label: 'Featured Businesses', href: '/admin/featured-businesses', icon: Sparkles, group: 'Community' },
  { label: 'Business Reviews', href: '/admin/reviews', icon: MessageSquareWarning, group: 'Community' },
  { label: 'Case Studies', href: '/admin/case-studies', icon: FileText, group: 'Community', pending: 'caseStudies' },
  { label: 'Jobs', href: '/admin/jobs', icon: Briefcase, group: 'Community' },
  { label: 'Classifieds', href: '/admin/classifieds', icon: Tag, group: 'Community' },
  { label: 'Support Partners', href: '/admin/partners', icon: Handshake, group: 'Community', pending: 'partners' },
  { label: 'Organisations', href: '/admin/organisations', icon: Building2, group: 'Community' },
  { label: 'Privilege Cards', href: '/admin/privilege-cards', icon: TicketPercent, group: 'Community' },
  { label: 'Partner Offers', href: '/admin/offers', icon: TicketPercent, group: 'Community' },

  { label: 'Events', href: '/admin/events', icon: CalendarDays, group: 'Content' },
  { label: 'News', href: '/admin/news', icon: Newspaper, group: 'Content' },
  { label: 'Info Hub', href: '/admin/info', icon: BookOpen, group: 'Content' },
  { label: 'Gallery', href: '/admin/gallery', icon: Images, group: 'Content' },

  { label: 'Email Campaigns', href: '/admin/email', icon: Mail, group: 'Tools' },
  { label: 'Bulk Import', href: '/admin/import', icon: Upload, group: 'Tools' },
  { label: 'Professions', href: '/admin/professions', icon: IdCard, group: 'Tools' },

  { label: 'Reports', href: '/admin/reports', icon: FileBarChart, group: 'Insights' },
  { label: 'Inactive Members', href: '/admin/churn-risk', icon: TrendingDown, group: 'Insights' },
  { label: 'SEO Audit', href: '/admin/seo-audit', icon: SearchCheck, group: 'Insights' },
  { label: 'App Installs', href: '/admin/pwa/install-stats', icon: Download, group: 'Insights' },
  { label: 'Offline Use', href: '/admin/pwa/offline-usage', icon: WifiOff, group: 'Insights' },

  { label: 'Notice bar', href: '/admin/notice-bar', icon: Megaphone, group: 'System' },
  { label: 'Settings', href: '/admin/settings', icon: Settings, group: 'System' },
  { label: 'Audit Log', href: '/admin/audit-log', icon: ScrollText, group: 'System' },
  { label: 'Document Vault Log', href: '/admin/vault-audit', icon: ShieldCheck, group: 'System' },
];

export const ADMIN_NAV_GROUP_ORDER: AdminNavGroup[] = ['Overview', 'Registrations', 'Community', 'Content', 'Tools', 'Insights', 'System'];

/** Used less often, so the side menu keeps these closed until opened. */
export const ADMIN_NAV_CLOSED_GROUPS: AdminNavGroup[] = ['Tools', 'Insights', 'System'];
