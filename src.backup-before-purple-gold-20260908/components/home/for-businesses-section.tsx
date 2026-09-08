import Link from 'next/link';
import { Briefcase, Building2, MessageCircle, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollReveal } from '@/components/scroll-reveal';

// Expose Business Registration — homepage promo for the real
// self-service /business-register flow (Registration Phase 3.1). Every
// benefit below maps to a feature that actually exists today (checked
// against businesses.ts's own router before writing this copy, same
// discipline as popular-categories.tsx's own comment on only linking
// real pages): the business directory's real search/filtering,
// my-jobs-section.tsx's real job-posting flow, and business-reviews.ts
// + the real quote-requests flow (`getMyBusinessQuestions`,
// dashboard-view.tsx's "My Quote Requests"). No membership-count claim
// ("1000+ professionals") — this app's own member/business rows moved
// to a fresh native Postgres cluster recently and this component has no
// live count to check, so the copy stays generic rather than inventing
// a number.
const BENEFITS = [
  {
    icon: Search,
    label: 'Get discovered',
    body: 'Show up in the business directory search the community already uses.',
  },
  {
    icon: Briefcase,
    label: 'Post jobs',
    body: 'List openings and reach professionals looking for work.',
  },
  {
    icon: MessageCircle,
    label: 'Reviews & quote requests',
    body: 'Collect real reviews and respond to quote requests from customers.',
  },
];

export function ForBusinessesSection() {
  return (
    <section className="border-y border-border bg-gold/5 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl text-center">
        <h2 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
          Are you a business owner?
        </h2>
        <p className="mt-2 text-text-secondary">
          Register your business on Abu Dhabi Malayalees to reach the community.
        </p>

        <ScrollReveal className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {BENEFITS.map(({ icon: Icon, label, body }) => (
            <Card key={label} className="items-center gap-2 rounded-lg py-6 text-center shadow-sm ring-border">
              <span className="mx-auto flex size-11 items-center justify-center rounded-full border border-gold text-gold">
                <Icon className="size-5" strokeWidth={1.75} />
              </span>
              <span className="text-sm font-semibold text-foreground">{label}</span>
              <p className="px-4 text-sm text-text-secondary">{body}</p>
            </Card>
          ))}
        </ScrollReveal>

        <Button
          size="lg"
          render={<Link href="/business-register" />}
          className="mt-8 bg-gold text-gold-foreground hover:bg-gold/85"
        >
          <Building2 className="size-4" />
          Get Started
        </Button>
      </div>
    </section>
  );
}
