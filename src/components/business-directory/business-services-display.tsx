'use client';

import { useState } from 'react';
import { Pager } from '@/components/ui/pager';
import Link from 'next/link';
import Image from 'next/image';
import { Clock, MessageCircle, Package } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const SORT_LABELS: Record<string, string> = {
  newest: 'Newest',
  price_asc: 'Price: Low to High',
  price_desc: 'Price: High to Low',
  popularity: 'Most Popular',
};

function formatPrice(price: string | null, currency: string) {
  if (price == null) return 'Price on request';
  return `${currency} ${Number(price).toLocaleString()}`;
}

// Task 3 — "Inquire" button. This app has no booking/checkout system
// for businesses (see businesses.inquireService's own comment), so
// inquiring reveals the business's real contact channels (same signed-
// in-only gate as the profile page's own contact info block) and opens
// WhatsApp directly when one is on file — the same `wa.me` pattern this
// app already uses elsewhere (classifieds contact-seller, profile QR
// share), not a fabricated new messaging system.
function InquireButton({ serviceId, serviceName, businessId }: { serviceId: string; serviceName: string; businessId: string }) {
  const { data: session } = authClient.useSession();
  const inquire = trpc.businesses.inquireService.useMutation();

  if (!session?.user) {
    return (
      <Button
        size="sm"
        render={<Link href={`/login?redirect=/business-directory/${businessId}`} />}
        className="bg-gold text-gold-foreground hover:bg-gold/85"
      >
        Sign in to Inquire
      </Button>
    );
  }

  if (inquire.data) {
    const message = encodeURIComponent(`Hi, I'm interested in "${serviceName}".`);
    return inquire.data.whatsapp ? (
      <Button
        size="sm"
        render={<a href={`https://wa.me/${inquire.data.whatsapp.replace(/[^0-9]/g, '')}?text=${message}`} target="_blank" rel="noopener noreferrer" />}
        className="bg-gold text-gold-foreground hover:bg-gold/85"
      >
        <MessageCircle className="size-4" />
        WhatsApp
      </Button>
    ) : inquire.data.phone || inquire.data.email ? (
      <span className="text-xs text-text-secondary">
        {inquire.data.phone && <span className="block">{inquire.data.phone}</span>}
        {inquire.data.email && <span className="block">{inquire.data.email}</span>}
      </span>
    ) : (
      <span className="text-xs text-text-secondary">No contact info on file.</span>
    );
  }

  return (
    <Button size="sm" disabled={inquire.isPending} onClick={() => inquire.mutate({ id: serviceId })} className="bg-gold text-gold-foreground hover:bg-gold/85">
      {inquire.isPending ? 'Loading...' : 'Inquire'}
    </Button>
  );
}

export function BusinessServicesDisplay({ businessId, businessName }: { businessId: string; businessName: string }) {
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'popularity'>('newest');
  const [page, setPage] = useState(1);
  const { data, isLoading } = trpc.businesses.getServices.useQuery({ businessId, sortBy, page });

  if (!isLoading && (!data || data.items.length === 0)) return null;

  return (
    <div className="mt-4 rounded-lg border border-border bg-card p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
          <Package className="size-5 text-gold" strokeWidth={1.75} />
          Services
        </h2>
        <Select value={sortBy} onValueChange={(v) => { if (v) { setSortBy(v as typeof sortBy); setPage(1); } }}>
          <SelectTrigger aria-label="Sort by" className="h-9 w-44 rounded-lg bg-background text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {isLoading ? (
          <Skeleton className="h-24 rounded-lg" />
        ) : (
          data!.items.map((svc) => (
            <div key={svc.id} className="flex flex-col gap-3 rounded-lg border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                {svc.photos[0] && (
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-lg">
                    {/* SEO Phase 5.2 task 2 -- "[Business Name] - [Service/Product
                        Description]" alt format. */}
                    <Image src={svc.photos[0]} alt={`${businessName} - ${svc.name}`} fill sizes="64px" className="object-cover" />
                  </div>
                )}
                <div className="min-w-0">
                  <Link href={`/business-directory/${businessId}/service/${svc.id}`} className="font-medium text-foreground hover:underline">
                    {svc.name}
                  </Link>
                  {svc.description && <p className="mt-0.5 line-clamp-2 text-sm text-text-secondary">{svc.description}</p>}
                  <p className="mt-1 flex items-center gap-2 text-sm text-gold">
                    {formatPrice(svc.price, svc.currency)}
                    {svc.durationMinutes && (
                      <span className="flex items-center gap-1 text-text-secondary">
                        <Clock className="size-3.5" />
                        {svc.durationMinutes} min
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div className="shrink-0 sm:self-center">
                <InquireButton serviceId={svc.id} serviceName={svc.name} businessId={businessId} />
              </div>
            </div>
          ))
        )}
      </div>

      {data && <Pager page={page} totalPages={data.totalPages} onPage={setPage} />}
    </div>
  );
}
