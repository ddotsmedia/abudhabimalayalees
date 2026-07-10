import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ProfileForm } from '@/components/profile/profile-form';

export const metadata: Metadata = { title: 'My Profile | Abu Dhabi Malayalees' };

export default function ProfilePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">My Profile</h1>
          <p className="mt-1 mb-6 text-text-secondary">
            This is what other community members see about you in the directory.
          </p>
          <ProfileForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
