'use client';

import { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Tag, Briefcase, User, ExternalLink, Heart, BarChart3, MessageCircle, Receipt, CalendarCheck, FileText, Sparkles, Building2 } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { MembershipNumberSection } from '@/components/profile/membership-number';
import { MyClassifiedsSection } from '@/components/dashboard/my-classifieds-section';
import { MyJobsSection } from '@/components/dashboard/my-jobs-section';
import { MyFavoritesSection } from '@/components/dashboard/my-favorites-section';
import { CompletionProgressSection } from '@/components/dashboard/completion-progress-section';
import { NextStepsNudge } from '@/components/dashboard/next-steps-nudge';
import { EngagementMetricsCard } from '@/components/dashboard/engagement-metrics-card';
import { ExportProfileDropdown } from '@/components/dashboard/export-profile-dropdown';
import { MessagesSection } from '@/components/dashboard/messages-section';
import { RecommendationsSection } from '@/components/dashboard/recommendations-section';
import { TransactionHistory } from '@/components/classifieds/transaction-history';
import { ProfileAnalyticsWidget } from '@/components/dashboard/profile-analytics-widget';
import { FeaturedAchievementsWidget } from '@/components/dashboard/featured-achievements-widget';
import { ActivityFeedWidget } from '@/components/dashboard/activity-feed-widget';
import { AchievementConfetti } from '@/components/dashboard/achievement-confetti';

// Optimization Phase 5 task 2 — this was already conditionally *rendered*
// only when the "Seller Analytics" tab is active, but it was still
// statically imported, so its `recharts` bundle shipped on every
// dashboard load regardless of which tab a viewer actually opens.
// `next/dynamic` makes that deferral real at the bundle level, not just
// at render time.
const SellerAnalyticsSection = dynamic(
  () => import('@/components/dashboard/seller-analytics-section').then((m) => m.SellerAnalyticsSection),
  { ssr: false, loading: () => <Skeleton className="h-64 rounded-lg" /> },
);

const SECTIONS = [
  { key: 'recommended' as const, label: 'Recommended for You', icon: Sparkles },
  { key: 'classifieds' as const, label: 'My Classifieds', icon: Tag },
  { key: 'messages' as const, label: 'Messages', icon: MessageCircle },
  { key: 'my-sales' as const, label: 'My Sales', icon: Receipt },
  { key: 'analytics' as const, label: 'Seller Analytics', icon: BarChart3 },
  { key: 'favorites' as const, label: 'My Favorites', icon: Heart },
  { key: 'jobs' as const, label: 'My Job Posts', icon: Briefcase },
  { key: 'profile' as const, label: 'My Profile', icon: User },
];

export function DashboardView() {
  const { data: session } = authClient.useSession();
  const [active, setActive] = useState<(typeof SECTIONS)[number]['key']>('classifieds');
  // Expose Business Registration — every signed-in dashboard visitor has
  // already completed the professional registration wizard (that's the
  // only way to reach /dashboard, see register-form.tsx's own
  // registrationStep gate), so "Professional users" doesn't need a
  // separate role check here; the real distinction the task asked for
  // is "not business owners", which businesses.getMyBusinesses (real
  // ownerId-scoped query, businesses.ts) answers directly. Hidden while
  // loading/errored rather than defaulting to visible, so an
  // already-registered owner never sees a flash of this button.
  const myBusinesses = trpc.businesses.getMyBusinesses.useQuery();

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <AchievementConfetti />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">My Dashboard</h1>
          <p className="mt-1 text-text-secondary">
            {session?.user?.name || session?.user?.email} — everything you&apos;ve posted, in one place.
          </p>
        </div>
        {/* Business Directory Phase 2.3 task 5's own literal
            "/dashboard/my-bookings" — a real separate route, not another
            inline tab like the section buttons below. */}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" render={<Link href="/dashboard/my-bookings" />}>
            <CalendarCheck className="size-4" />
            My Bookings
          </Button>
          {/* Business Directory Phase 9.2 task 3's own literal
              "/dashboard/my-quote-requests" -- same real-separate-route
              convention as "My Bookings" right above it (Business
              Directory Phase 2.3), not another inline tab. */}
          <Button variant="outline" render={<Link href="/dashboard/my-quote-requests" />}>
            <FileText className="size-4" />
            My Quote Requests
          </Button>
          {/* Hyper-Personalization Phase 3.3 task 5's own literal
              "/dashboard/feed" — same real-separate-route convention as
              the two buttons above (infinite scroll needs its own page,
              not a bounded inline tab). */}
          <Button variant="outline" render={<Link href="/dashboard/feed" />}>
            <Sparkles className="size-4" />
            My Feed
          </Button>
          {myBusinesses.data?.length === 0 && (
            <Button variant="outline" render={<Link href="/business-register" />}>
              <Building2 className="size-4" />
              Register Business
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <MembershipNumberSection />
        <CompletionProgressSection />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ProfileAnalyticsWidget />
        <FeaturedAchievementsWidget />
        <ActivityFeedWidget />
      </div>

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
        {SECTIONS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActive(key)}
            className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
              active === key
                ? 'border-gold text-gold'
                : 'border-transparent text-text-secondary hover:text-foreground'
            }`}
          >
            <Icon className="size-4" strokeWidth={1.75} />
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {active === 'recommended' && <RecommendationsSection />}
        {active === 'classifieds' && <MyClassifiedsSection />}
        {active === 'messages' && <MessagesSection />}
        {active === 'my-sales' && <TransactionHistory />}
        {active === 'analytics' && <SellerAnalyticsSection />}
        {active === 'favorites' && <MyFavoritesSection />}
        {active === 'jobs' && <MyJobsSection />}
        {active === 'profile' && (
          <div className="flex flex-col gap-4">
            <EngagementMetricsCard />
            <ExportProfileDropdown />
            <NextStepsNudge />
            <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card py-16 text-center">
              <User className="size-10 text-text-secondary" strokeWidth={1.5} />
              <p className="text-text-secondary">Manage your member profile details.</p>
              <Button render={<Link href="/profile" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
                <ExternalLink className="size-4" />
                Go to profile
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
