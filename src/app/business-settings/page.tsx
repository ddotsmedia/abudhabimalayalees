import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MyBusinessPhotos } from '@/components/business-directory/my-business-photos';
import { BusinessSocialLinksManager } from '@/components/business-directory/business-social-links-manager';
import { BusinessCaseStudiesManager } from '@/components/business-directory/business-case-studies-manager';
import { BusinessAboutManager } from '@/components/business-directory/business-about-manager';
import { BusinessHoursAmenitiesManager } from '@/components/business-directory/business-hours-amenities-manager';

export const metadata: Metadata = { title: 'Business Settings | Abudhabi Malayalees' };

// Registration Phase 6.4 — the brief names this page "/business-settings"
// (not "/business-settings/media" like Phase 6.3's page), so this is a
// second, sibling page under that same hub rather than a "/media"
// sub-route — both share the same real Server Component session check as
// /business-register. See BLOCKERS.md.
export default async function BusinessSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login?redirect=/business-settings');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Business Settings</h1>
            <p className="mt-1 text-text-secondary">Add photos, hours, links and more to your registered businesses.</p>
            <Link href="/business-settings/media" className="inline-flex min-h-11 items-center mt-1 text-sm text-gold hover:underline">
              Manage business media &rarr;
            </Link>
            <Link href="/business-settings/services" className="flex min-h-11 items-center text-sm text-gold hover:underline">
              Manage services & products &rarr;
            </Link>
            <Link href="/business-settings/products" className="flex min-h-11 items-center text-sm text-gold hover:underline">
              Manage B2B product catalog &rarr;
            </Link>
            <Link href="/business-settings/availability" className="flex min-h-11 items-center text-sm text-gold hover:underline">
              Manage service availability &rarr;
            </Link>
            <Link href="/business-settings/bookings" className="flex min-h-11 items-center text-sm text-gold hover:underline">
              View bookings &rarr;
            </Link>
            <Link href="/business-settings/verification" className="flex min-h-11 items-center text-sm text-gold hover:underline">
              Business verification &rarr;
            </Link>
            <Link href="/business-settings/inquiries" className="flex min-h-11 items-center text-sm text-gold hover:underline">
              View inquiries &rarr;
            </Link>
            <Link href="/business-settings/integrations" className="flex min-h-11 items-center text-sm text-gold hover:underline">
              Integrations (Google Business Profile) &rarr;
            </Link>
            {/* SEO Phase 7.7 -- citation tracker + Google Maps link both
                live on their own dedicated page (comparable size/scope
                to the other sub-routes above), linked from this hub the
                same way every other sub-route is. */}
            <Link href="/business-settings/citations" className="flex min-h-11 items-center text-sm text-gold hover:underline">
              Citation tracker (Google Maps, Facebook, Yelp & more) &rarr;
            </Link>
            {/* FEATURE: Business Analytics Dashboard — same hub-link
                convention as every sub-route above. */}
            <Link href="/business-settings/analytics" className="flex min-h-11 items-center text-sm text-gold hover:underline">
              View analytics (views, inquiries, conversions) &rarr;
            </Link>
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">Cover photo and gallery</h2>
            <p className="mt-1 text-sm text-text-secondary">Shown on your public listing. Use your own photos.</p>
          </div>
          <MyBusinessPhotos />

          <BusinessSocialLinksManager />

          {/* Business Directory Phase 11.1 task 2/3 -- owner-facing form
              for the new company description/mission/vision/values/
              history fields, placed alongside this page's other
              per-business content managers. */}
          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">About Your Business</h2>
            <p className="mt-1 text-sm text-text-secondary">
              Add a company description, mission, vision, values, and founding story — shown on your public profile.
            </p>
          </div>
          <BusinessAboutManager />

          {/* Advanced Business Directory Listing Page -- owner-facing
              form for the new `amenities`/`structuredHours` columns, same
              inline-on-this-page placement as the About section above
              (not a dedicated sub-route -- comparable size). */}
          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">Hours & Amenities</h2>
            <p className="mt-1 text-sm text-text-secondary">
              Set your real opening hours and amenities — powers the &quot;Open now&quot; filter and amenity chips on the business directory.
            </p>
          </div>
          <BusinessHoursAmenitiesManager />

          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">Case Studies</h2>
            <p className="mt-1 text-sm text-text-secondary">
              Submit a success story for admin approval — it appears on your public profile once published.
            </p>
          </div>
          <BusinessCaseStudiesManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
