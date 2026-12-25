import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { CalendarDays, MapPin, Wallet, Users, Mail, Phone, Lock, Globe } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { Button } from '@/components/ui/button';
import { EVENT_CATEGORY_LABELS, formatEventDate, formatEventPrice } from '@/components/events/event-card';
import { getServerCaller } from '@/lib/trpc/server';
import { getPageMetadata, resolveContentImage } from '@/lib/metadata';
import { buildEventSchema, safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';
import { ShareButton } from '@/components/ui/share-button';

// SEO Phase 7.4 — this route had NO metadata export at all before this
// phase (confirmed via grep — the one real gap this brief's own page
// list pointed at that genuinely didn't already exist, unlike the rest
// of this brief's asks which SEO Phase 1.1-1.3 already shipped). Thin
// wrapper over the centralized getPageMetadata, same shape as
// jobs/[id]/page.tsx's own generateMetadata. `getById` already gates to
// `status: 'published'` (see events.ts), so a draft/unpublished event
// never generates real metadata either.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const caller = await getServerCaller();
  const event = await caller.events.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!event) return getPageMetadata({ pageType: 'notFound', entityLabel: 'Event' });

  const image = await resolveContentImage(event.featuredImage);
  return getPageMetadata({
    pageType: 'eventDetail',
    title: event.title,
    metaTitle: event.metaTitle,
    metaDescription: event.metaDescription,
    description: event.description,
    category: event.category,
    venue: event.venue,
    city: event.city,
    path: `/events/${id}`,
    image,
  });
}

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const caller = await getServerCaller();

  const event = await caller.events.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });

  if (!event) notFound();

  // Top 5 Priority Technologies session -- events/[id] had no share
  // affordance at all. Same real-request-host pattern `/directory/[id]`
  // and this session's own `jobs/[id]` wiring already use.
  const requestHeaders = await headers();
  const host = requestHeaders.get('host') ?? 'abudhabimalayalees.com';
  const shareUrl = `https://${host}/events/${id}`;

  // SEO Phase 7.5 — same `resolveContentImage` call this page's own
  // `generateMetadata` above already makes for `og:image`, reused here
  // (not re-derived) for the Event schema's own `image` field.
  const image = await resolveContentImage(event.featuredImage);
  const jsonLd = safeBuildSchema(() => buildEventSchema(event, image));

  return (
    <>
      <SiteHeader />
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(jsonLd)} />}
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <Link href="/events" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
              &larr; Back to events
            </Link>
            <ShareButton url={shareUrl} title={event.title} text={event.venue ?? event.city ?? undefined} />
          </div>

          <div className="mt-6 overflow-hidden rounded-lg border border-border bg-card shadow-sm">
            {event.featuredImage ? (
              // eslint-disable-next-line @next/next/no-img-element -- local/hotlinked source, no configured image domain to optimize against
              <img src={event.featuredImage} alt={event.title} className="aspect-video w-full object-cover" />
            ) : (
              <div className="flex aspect-video w-full items-center justify-center bg-gold/10 text-gold">
                <CalendarDays className="size-10" strokeWidth={1.5} />
              </div>
            )}

            <div className="flex flex-col gap-4 p-8">
              <span className="w-fit rounded-full bg-muted px-2.5 py-1 text-xs text-text-secondary">
                {EVENT_CATEGORY_LABELS[event.category] ?? event.category}
              </span>
              <h1 className="font-heading text-2xl font-semibold text-foreground">{event.title}</h1>
              {event.organisationSlug && <p className="text-sm text-text-secondary">By <Link href={`/associations/${event.organisationSlug}`} className="font-semibold text-[#1f4fd8] underline">{event.organizerName}</Link></p>}

              <div className="flex flex-wrap items-center gap-4 text-sm text-text-secondary">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="size-4" />
                  {formatEventDate(event.startDate)}
                </span>
                {(event.venue || event.city) && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-4" />
                    {[event.venue, event.city].filter(Boolean).join(', ')}
                  </span>
                )}
                {event.capacity && (
                  <span className="flex items-center gap-1.5">
                    <Users className="size-4" />
                    Capacity {event.capacity}
                  </span>
                )}
                <span className="flex items-center gap-1.5 font-medium text-gold">
                  <Wallet className="size-4" />
                  {formatEventPrice(event)}
                </span>
              </div>

              {event.eventType !== 'offline' && event.virtualLink && (
                <p className="flex items-center gap-1.5 text-sm text-text-secondary">
                  <Globe className="size-4" />
                  {event.eventType === 'hybrid' ? 'Hybrid event — ' : 'Online event — '}
                  <a href={event.virtualLink} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
                    join link
                  </a>
                </p>
              )}

              <p className="whitespace-pre-line text-sm text-foreground/90">{event.description}</p>

              {event.tags && event.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {event.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-gold/30 px-2 py-0.5 text-xs text-gold">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {(event.contactEmail || event.contactPhone || !event.contactInfoVisible) && (
                <div className="border-t border-border pt-4">
                  {event.contactInfoVisible ? (
                    <div className="flex flex-col gap-2 text-sm">
                      {event.contactEmail && (
                        <a href={`mailto:${event.contactEmail}`} className="flex items-center gap-1.5 text-gold hover:underline">
                          <Mail className="size-4" />
                          {event.contactEmail}
                        </a>
                      )}
                      {event.contactPhone && (
                        <a href={`tel:${event.contactPhone}`} className="flex items-center gap-1.5 text-gold hover:underline">
                          <Phone className="size-4" />
                          {event.contactPhone}
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-sm text-text-secondary">
                      <span className="flex items-center gap-1.5">
                        <Lock className="size-4" />
                        Sign in to view organizer contact details
                      </span>
                      <Button
                        render={<Link href={`/login?redirect=/events/${event.id}`} />}
                        className="bg-gold text-gold-foreground hover:bg-gold/85"
                      >
                        Sign in
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
