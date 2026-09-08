import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MyBookingsView } from '@/components/dashboard/my-bookings-view';

export const metadata: Metadata = { title: 'My Bookings | Abu Dhabi Malayalees' };

export default function MyBookingsPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <MyBookingsView />
      </main>
      <SiteFooter />
    </>
  );
}
