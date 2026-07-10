import Link from 'next/link';
import {
  Briefcase,
  Building2,
  CalendarDays,
  Newspaper,
  Stethoscope,
  Tags,
  UtensilsCrossed,
} from 'lucide-react';
import { Card } from '@/components/ui/card';

// Only link a category where a real page + a genuinely matching filter
// exists — checked the members/businesses/jobs/events schema before
// wiring these. Doctors and Restaurants map onto the business directory's
// category enum ('medical', 'restaurant'); Jobs has its own board (Phase
// 5); Events now has its own page (Phase 8); Classifieds now has its own
// board too (see BLOCKERS.md). News still has no backing table or page,
// so it stays unlinked with a "Coming soon" badge instead of pointing at
// a 404 — see BLOCKERS.md.
const CATEGORIES = [
  { label: 'Doctors', icon: Stethoscope, href: '/business-directory?category=medical' },
  { label: 'Jobs', icon: Briefcase, href: '/jobs' },
  { label: 'Businesses', icon: Building2, href: '/business-directory' },
  { label: 'Events', icon: CalendarDays, href: '/events' },
  { label: 'Restaurants', icon: UtensilsCrossed, href: '/business-directory?category=restaurant' },
  { label: 'Classifieds', icon: Tags, href: '/classifieds' },
  { label: 'News', icon: Newspaper, href: null },
];

export function PopularCategories() {
  return (
    <section className="px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-heading text-center text-2xl font-semibold text-foreground sm:text-3xl">
          Popular Categories
        </h2>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-7">
          {CATEGORIES.map(({ label, icon: Icon, href }) => {
            const card = (
              <Card
                className={`relative items-center gap-2.5 rounded-lg py-6 text-center shadow-sm ring-border ${
                  href ? 'cursor-pointer transition-transform hover:-translate-y-0.5 hover:shadow-md' : 'opacity-70'
                }`}
              >
                {!href && (
                  <span className="absolute top-2 right-2 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-text-secondary">
                    Coming soon
                  </span>
                )}
                <span className="mx-auto flex size-11 items-center justify-center rounded-full border border-gold text-gold">
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <span className="text-sm font-medium text-foreground">{label}</span>
              </Card>
            );

            return href ? (
              <Link key={label} href={href}>
                {card}
              </Link>
            ) : (
              <div key={label}>{card}</div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
