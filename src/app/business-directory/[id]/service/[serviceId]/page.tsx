import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { Clock, Package } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { ServiceBookingCalendar } from '@/components/business-directory/service-booking-calendar';
import { buildServiceSchema, safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';

export const metadata: Metadata = { title: 'Service | Abudhabi Malayalees' };

function formatPrice(price: string | null, currency: string) {
  if (price == null) return 'Price on request';
  return `${currency} ${Number(price).toLocaleString()}`;
}

// Business Directory Phase 2.2 task 3 — unbriefed but necessary
// prerequisite: Business Directory Phase 2.1 never built a per-service
// detail page (services only ever showed inline on the business
// profile), but this task's own "service detail page shows calendar"
// presupposes one exists.
export default async function ServiceDetailPage({ params }: { params: Promise<{ id: string; serviceId: string }> }) {
  const { id, serviceId } = await params;
  const caller = await getServerCaller();

  const business = await caller.businesses.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!business) notFound();

  const service = await caller.businesses.getService({ id: serviceId }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!service || service.businessId !== id) notFound();

  // SEO Phase 2.2 — task 3's own Service schema, placed on this
  // individual "one page per service" detail page (the standard
  // "structured data lives on the page that describes that one entity"
  // convention, same as `/classifieds/[id]` getting one Product schema)
  // — see BLOCKERS.md for the real-route reconciliation (this app has
  // no `/business-directory/[id]/services` plural list route for the
  // task brief's own wording to have meant).
  // SEO Phase 7.3 task 5 -- wrapped so a generation bug skips the schema
  // block instead of crashing the whole page.
  const jsonLd = safeBuildSchema(() => buildServiceSchema(service, business));

  return (
    <>
      <SiteHeader />
      {/* SEO Phase 2.2 — same placement convention as every other JSON-LD
          script in this app: right after <SiteHeader />. */}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(jsonLd)} />}
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <Link href={`/business-directory/${id}`} className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to {business.name}
          </Link>

          <div className="mt-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
            {service.photos[0] ? (
              <div className="relative -mx-6 -mt-6 aspect-video w-[calc(100%+3rem)] sm:-mx-8 sm:-mt-8 sm:w-[calc(100%+4rem)]">
                <Image
                  src={service.photos[0]}
                  alt={`${business.name} - ${service.name}`}
                  fill
                  sizes="(max-width: 640px) 100vw, 700px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="-mx-6 -mt-6 flex aspect-video w-[calc(100%+3rem)] items-center justify-center bg-gold/10 text-gold sm:-mx-8 sm:-mt-8 sm:w-[calc(100%+4rem)]">
                <Package className="size-10" strokeWidth={1.5} />
              </div>
            )}

            <span className="mt-4 flex w-fit items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-text-secondary">{business.name}</span>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-foreground">{service.name}</h1>
            <p className="mt-1 flex items-center gap-2 text-lg text-gold">
              {formatPrice(service.price, service.currency)}
              {service.durationMinutes && (
                <span className="flex items-center gap-1 text-sm text-text-secondary">
                  <Clock className="size-4" />
                  {service.durationMinutes} min
                </span>
              )}
            </p>
            {service.description && <p className="mt-3 text-sm text-foreground/90">{service.description}</p>}
          </div>

          <ServiceBookingCalendar
            serviceId={service.id}
            businessId={id}
            serviceName={service.name}
            businessName={business.name}
            businessArea={business.area}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
