import Link from 'next/link';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import { User, BadgeCheck, Phone, Lock } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { Button } from '@/components/ui/button';
import { auth } from '@/lib/auth';
import { getServerCaller } from '@/lib/trpc/server';
import { ClassifiedCard } from '@/components/classifieds/classified-card';
import { SellerPerformanceCard } from '@/components/classifieds/seller-performance-card';
import { StarRow } from '@/components/classifieds/classified-rating';
import { TransactionHistory } from '@/components/classifieds/transaction-history';

export const metadata: Metadata = {
  title: 'Seller Profile | Abudhabi Malayalees',
  description: 'Listings, reviews, and performance for this classifieds seller.',
};

// Classifieds Phase 8.2. Deliberately never 404s — a sellerId with zero
// listings/reviews/members row still renders a real (if mostly empty)
// page, same "zeroed, not an error" posture as getSellerPerformance
// itself. See BLOCKERS.md.
export default async function SellerProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const caller = await getServerCaller();

  const [profile, listings, reviews] = await Promise.all([
    caller.classifieds.getSellerProfile({ sellerId: id }),
    caller.classifieds.getSellerListings({ sellerId: id }),
    caller.classifieds.getSellerReviews({ sellerId: id, page: 1 }),
  ]);

  // Classifieds Phase 9.2 — task 5's privacy rule: only the seller
  // themselves or an admin gets the Transaction History section on this
  // otherwise-public page. Checked server-side (not just left to the
  // client's own FORBIDDEN handling) so a non-owner viewer never even
  // sees the section heading with nothing under it.
  const session = await auth.api.getSession({ headers: await headers() });
  const canViewTransactions = session?.user?.id === id || session?.user?.role === 'admin';

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
          <Link href="/classifieds" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to classifieds
          </Link>

          <div className="mt-6 flex flex-col gap-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:flex-row sm:items-start sm:justify-between sm:p-8">
            <div className="flex items-center gap-4">
              {profile.photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against
                <img src={profile.photo} alt={profile.name} loading="lazy" className="size-16 shrink-0 rounded-full object-cover" />
              ) : (
                <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-muted text-text-secondary">
                  <User className="size-7" strokeWidth={1.5} />
                </div>
              )}
              <div>
                <h1 className="font-heading text-xl font-semibold text-foreground">{profile.name}</h1>
                {profile.isVerified && (
                  <span className="mt-1 flex w-fit items-center gap-1 text-sm font-medium text-gold">
                    <BadgeCheck className="size-4" />
                    Verified Seller
                  </span>
                )}
              </div>
            </div>
            <div className="w-full sm:w-72">
              <SellerPerformanceCard sellerId={id} hideProfileLink />
            </div>
          </div>

          <div className="mt-6 border-t border-border pt-6">
            {profile.contactInfoVisible ? (
              profile.contactPhone ? (
                <Button render={<a href={`tel:${profile.contactPhone}`} />} className="bg-gold text-gold-foreground hover:bg-gold/85">
                  <Phone className="size-4" />
                  {profile.contactPhone}
                </Button>
              ) : (
                <p className="text-sm text-text-secondary">No contact number on file — see an active listing below.</p>
              )
            ) : (
              <div className="flex flex-col items-start gap-2 text-sm text-text-secondary">
                <span className="flex items-center gap-1.5">
                  <Lock className="size-4" />
                  Sign in to view the contact number
                </span>
                <Button
                  render={<Link href={`/login?redirect=/classifieds/seller/${id}`} />}
                  className="bg-gold text-gold-foreground hover:bg-gold/85"
                >
                  Sign in
                </Button>
              </div>
            )}
          </div>

          <section className="mt-10">
            <h2 className="font-heading text-lg font-semibold text-foreground">Active Listings ({listings.length})</h2>
            {listings.length === 0 ? (
              <p className="mt-3 text-sm text-text-secondary">No active listings right now.</p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {listings.map((item) => (
                  <ClassifiedCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </section>

          <section className="mt-10">
            <h2 className="font-heading text-lg font-semibold text-foreground">Reviews ({reviews.total})</h2>
            {reviews.items.length === 0 ? (
              <p className="mt-3 text-sm text-text-secondary">No reviews yet.</p>
            ) : (
              <div className="mt-4 flex flex-col gap-3">
                {reviews.items.map((r) => (
                  <div key={r.id} className="rounded-lg border border-border bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StarRow value={r.rating} />
                      <Link href={`/classifieds/${r.listingId}`} className="text-xs text-gold hover:underline">
                        {r.listingTitle}
                      </Link>
                    </div>
                    {r.reviewText && <p className="mt-2 text-sm text-foreground/90">{r.reviewText}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>

          {canViewTransactions && (
            <section className="mt-10">
              <h2 className="font-heading text-lg font-semibold text-foreground">Transaction History</h2>
              <div className="mt-4">
                <TransactionHistory sellerId={id} />
              </div>
            </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
