import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { NotificationPreferencesForm } from '@/components/notifications/notification-preferences-form';

export const metadata: Metadata = { title: 'Notification Preferences | Abu Dhabi Malayalees' };

export default function NotificationSettingsPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Notification Preferences</h1>
          <NotificationPreferencesForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
