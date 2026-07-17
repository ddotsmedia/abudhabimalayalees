import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ProfileForm } from '@/components/profile/profile-form';
import { ProfileVisibilitySection } from '@/components/profile/profile-visibility-section';
import { ComplianceSection } from '@/components/profile/compliance-section';

export const metadata: Metadata = { title: 'My Profile | Abu Dhabi Malayalees' };

export default function ProfilePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">My Profile</h1>
            <p className="mt-1 text-text-secondary">
              This is what other community members see about you in the directory.
            </p>
          </div>
          <ProfileForm />
          <ProfileVisibilitySection />
          <ComplianceSection />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
