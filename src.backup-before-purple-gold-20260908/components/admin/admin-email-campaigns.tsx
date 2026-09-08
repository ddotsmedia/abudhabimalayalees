'use client';

import { useState } from 'react';
import { AdminNewsletterSubscribers } from '@/components/admin/admin-newsletter-subscribers';
import { AdminNewsletterCampaigns } from '@/components/admin/admin-newsletter-campaigns';

// Admin Panel Upgrade — real newsletter/broadcast campaign management.
// Distinct from the pre-existing "Email Campaigns" tRPC router
// (src/server/trpc/routers/email-campaigns.ts), which is a 2-button
// manual trigger for the automated per-user welcome/reminder emails —
// this page is a subscriber list + campaign builder, backed by the new
// adminNewsletter router. "Scheduled emails" (send-later/recurring) is
// explicitly out of scope — see admin-newsletter.ts's own comment.
export function AdminEmailCampaigns() {
  const [tab, setTab] = useState<'subscribers' | 'campaigns'>('campaigns');

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Email Campaigns</h1>
      <p className="mt-1 text-sm text-text-secondary">Newsletter subscribers and broadcast campaigns.</p>

      <div className="mt-6 flex gap-2 border-b border-border">
        {(['campaigns', 'subscribers'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`border-b-2 px-3 py-2 text-sm font-medium capitalize transition-colors ${tab === t ? 'border-gold text-gold' : 'border-transparent text-text-secondary hover:text-foreground'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-6">{tab === 'campaigns' ? <AdminNewsletterCampaigns /> : <AdminNewsletterSubscribers />}</div>
    </div>
  );
}
