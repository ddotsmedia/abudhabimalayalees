import type { Metadata } from 'next';
import { Users, Building2, Briefcase, Images, CalendarDays, ClipboardList, Tag, Newspaper, MessageSquareWarning, BookOpen, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { getServerCaller } from '@/lib/trpc/server';
import { AdminComplianceSummary } from '@/components/admin/admin-compliance-summary';
import { AdminDashboardOverview } from '@/components/admin/admin-dashboard-overview';

export const metadata: Metadata = { title: 'Admin Dashboard | Abu Dhabi Malayalees' };

const TILES = [
  { key: 'members' as const, label: 'Members', icon: Users, href: '/admin/members' },
  { key: 'businesses' as const, label: 'Businesses', icon: Building2, href: '/admin/businesses' },
  { key: 'jobs' as const, label: 'Jobs', icon: Briefcase, href: '/admin/jobs' },
  { key: 'galleryImages' as const, label: 'Gallery Images', icon: Images, href: '/admin/gallery' },
  { key: 'events' as const, label: 'Events', icon: CalendarDays, href: '/admin/events' },
  { key: 'llhRegistrations' as const, label: 'LLH Registrations', icon: ClipboardList, href: '/admin/llh-registrations' },
  { key: 'classifieds' as const, label: 'Classifieds', icon: Tag, href: '/admin/classifieds' },
  { key: 'newsPosts' as const, label: 'News Posts', icon: Newspaper, href: '/admin/news' },
  // Business Directory Phase 1.2 — unbriefed but consistent with every
  // other content type already on this dashboard.
  { key: 'pendingReviews' as const, label: 'Pending Reviews', icon: MessageSquareWarning, href: '/admin/reviews' },
  // Business Directory Phase 1.4 — same reasoning.
  { key: 'pendingCaseStudies' as const, label: 'Pending Case Studies', icon: BookOpen, href: '/admin/case-studies' },
  // Advanced Security Phase 4, re-prompted — task's own literal
  // "Dashboard widget: Pending Verifications: 23 (count)."
  { key: 'pendingVerifications' as const, label: 'Pending Verifications', icon: ShieldCheck, href: '/admin/verifications' },
];

export default async function AdminDashboardPage() {
  const caller = await getServerCaller();
  const counts = await caller.admin.dashboardCounts();

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Dashboard</h1>
      <p className="mt-1 text-sm text-text-secondary">Overview of community content.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {TILES.map(({ key, label, icon: Icon }) => (
          <Card key={key} className="rounded-lg shadow-sm ring-border">
            <CardContent className="flex flex-col gap-2 py-5">
              <span className="flex size-10 items-center justify-center rounded-full bg-gold/10 text-gold">
                <Icon className="size-5" strokeWidth={1.75} />
              </span>
              <p className="font-heading text-2xl font-semibold text-foreground">{counts[key]}</p>
              <p className="text-sm text-text-secondary">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <AdminDashboardOverview />

      <AdminComplianceSummary />
    </div>
  );
}
