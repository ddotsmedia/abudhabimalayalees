import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, Sparkles, History, Trophy, Compass, BadgeCheck } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MembershipNumberSection } from '@/components/profile/membership-number';
import { ProfileForm } from '@/components/profile/profile-form';
import { ProfileVisibilitySection } from '@/components/profile/profile-visibility-section';
import { ComplianceSection } from '@/components/profile/compliance-section';
import { MemberCoverSection } from '@/components/profile/member-cover-section';
import { MemberSocialLinksSection } from '@/components/profile/member-social-links-section';
import { ProfileOptimizationSection } from '@/components/profile/profile-optimization-section';
import { MemberSummarySection } from '@/components/profile/member-summary-section';
import { ProfileStrengthSection } from '@/components/profile/profile-strength-section';
import { VideoIntroSection } from '@/components/profile/video-intro-section';

export const metadata: Metadata = { title: 'My Profile | Abudhabi Malayalees' };

export default function ProfilePage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">My Profile</h1>
            <p className="mt-1 text-text-secondary">
              This is what other community members see about you in the directory.
            </p>
          </div>
          <MembershipNumberSection />
          <ProfileStrengthSection />
          <MemberCoverSection />
          <VideoIntroSection />
          <MemberSummarySection />
          <ProfileOptimizationSection />
          <ProfileForm />
          <ProfileVisibilitySection />
          <MemberSocialLinksSection />
          <ComplianceSection />
          <Link
            href="/profile/quiz"
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-6 shadow-sm transition-colors hover:border-gold/60 sm:p-8"
          >
            <Sparkles className="size-5 text-gold" />
            <div>
              <p className="font-heading text-lg font-semibold text-foreground">Personality Quiz</p>
              <p className="text-sm text-text-secondary">Discover your work style and values, then show it as a badge on your profile.</p>
            </div>
          </Link>
          <Link
            href="/profile/timeline"
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-6 shadow-sm transition-colors hover:border-gold/60 sm:p-8"
          >
            <History className="size-5 text-gold" />
            <div>
              <p className="font-heading text-lg font-semibold text-foreground">Career Timeline</p>
              <p className="text-sm text-text-secondary">Add jobs, education, certifications, and awards to your profile.</p>
            </div>
          </Link>
          <Link
            href="/profile/badges"
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-6 shadow-sm transition-colors hover:border-gold/60 sm:p-8"
          >
            <Trophy className="size-5 text-gold" />
            <div>
              <p className="font-heading text-lg font-semibold text-foreground">Badges & Achievements</p>
              <p className="text-sm text-text-secondary">Earn badges for platform activity and track your progress.</p>
            </div>
          </Link>
          <Link
            href="/profile/career-path"
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-6 shadow-sm transition-colors hover:border-gold/60 sm:p-8"
          >
            <Compass className="size-5 text-gold" />
            <div>
              <p className="font-heading text-lg font-semibold text-foreground">Career Path Suggestions</p>
              <p className="text-sm text-text-secondary">Get AI-powered career progression paths and a skill-gap analysis.</p>
            </div>
          </Link>
          <Link
            href="/profile/verify"
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-6 shadow-sm transition-colors hover:border-gold/60 sm:p-8"
          >
            <BadgeCheck className="size-5 text-gold" />
            <div>
              <p className="font-heading text-lg font-semibold text-foreground">Identity Verification</p>
              <p className="text-sm text-text-secondary">Verify your email, phone, and employment.</p>
            </div>
          </Link>
          <Link
            href="/profile/vault"
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-6 shadow-sm transition-colors hover:border-gold/60 sm:p-8"
          >
            <ShieldCheck className="size-5 text-gold" />
            <div>
              <p className="font-heading text-lg font-semibold text-foreground">Document Vault</p>
              <p className="text-sm text-text-secondary">Store your licenses, certificates, and registration documents securely.</p>
            </div>
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
