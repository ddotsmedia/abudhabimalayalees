'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Building2, Mail, MessageSquareText, Package, Phone, Search } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { InquirySource } from '@/server/db/schema/enums';

type MyBusiness = { id: string; name: string };

const SOURCE_LABELS: Record<InquirySource, string> = {
  business_page: 'Business Page',
  product_page: 'Product Page',
  search: 'Search',
};

const SOURCE_ICONS: Record<InquirySource, typeof Building2> = {
  business_page: Building2,
  product_page: Package,
  search: Search,
};

// Business Directory Phase 11.3 task 5 -- "business dashboard shows
// inquiry source." One card per owned business (same `getMyBusinesses`
// list pattern as `BusinessAboutManager`/`BusinessSocialLinksManager`),
// each with its own paginated `inquiries.getInquiries` list and a
// per-row source badge.
function BusinessInquiriesSection({ business }: { business: MyBusiness }) {
  const [page, setPage] = useState(1);
  const { data, isLoading } = trpc.inquiries.getInquiries.useQuery({ businessId: business.id, page });

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>

      {isLoading ? (
        <Skeleton className="h-24 rounded-lg" />
      ) : !data || data.items.length === 0 ? (
        <p className="text-sm text-text-secondary">No inquiries yet.</p>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {data.items.map((inquiry) => {
              const SourceIcon = SOURCE_ICONS[inquiry.source];
              return (
                <div key={inquiry.id} className="flex flex-col gap-1.5 rounded-lg border border-border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium text-foreground">{inquiry.name}</p>
                    <span className="flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-text-secondary">
                      <SourceIcon className="size-3" />
                      {SOURCE_LABELS[inquiry.source]}
                    </span>
                  </div>
                  {inquiry.company && <p className="text-xs text-text-secondary">{inquiry.company}</p>}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                    <a href={`mailto:${inquiry.email}`} className="flex items-center gap-1 hover:text-gold">
                      <Mail className="size-3.5" />
                      {inquiry.email}
                    </a>
                    <a href={`tel:${inquiry.phone}`} className="flex items-center gap-1 hover:text-gold">
                      <Phone className="size-3.5" />
                      {inquiry.phone}
                    </a>
                  </div>
                  <p className="flex items-start gap-1.5 text-sm text-foreground/90">
                    <MessageSquareText className="mt-0.5 size-3.5 shrink-0 text-gold" />
                    {inquiry.message}
                  </p>
                  <p className="text-xs text-text-secondary">{new Date(inquiry.createdAt).toLocaleString()}</p>
                </div>
              );
            })}
          </div>

          {data.totalPages > 1 && (
            <div className="mt-1 flex items-center justify-center gap-3">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Previous
              </Button>
              <span className="text-xs text-text-secondary">
                Page {data.page} of {data.totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function BusinessInquiriesManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-40 rounded-lg" />
      </div>
    );
  }

  const businesses = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <MessageSquareText className="size-8 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You don&apos;t have any registered businesses yet.</p>
        <Button render={<Link href="/business-register" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Register a business
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {businesses.map((business) => (
        <BusinessInquiriesSection key={business.id} business={business} />
      ))}
    </div>
  );
}
