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
import { ScrollReveal } from '@/components/scroll-reveal';

// Only link a category where a real page + a genuinely matching filter
// exists — checked the members/businesses/jobs/events/classifieds/news
// schema before wiring these. Doctors and Restaurants map onto the
// business directory's category enum ('medical', 'restaurant'); Jobs,
// Events, Classifieds, and now News (see BLOCKERS.md) each have their
// own board/page. Every category card now links somewhere real — the
// "Coming soon" treatment (still used elsewhere for genuinely-unbuilt
// features) no longer applies to any of these.
const CATEGORIES = [
  { label: 'Doctors', icon: Stethoscope, href: '/business-directory?category=medical' },
  { label: 'Jobs', icon: Briefcase, href: '/jobs' },
  { label: 'Businesses', icon: Building2, href: '/business-directory' },
  { label: 'Events', icon: CalendarDays, href: '/events' },
  { label: 'Restaurants', icon: UtensilsCrossed, href: '/business-directory?category=restaurant' },
  { label: 'Classifieds', icon: Tags, href: '/classifieds' },
  { label: 'News', icon: Newspaper, href: '/news' },
];

export function PopularCategories() {
  return (
    <section className="px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-heading text-center text-2xl font-semibold text-foreground sm:text-3xl">
          Popular Categories
        </h2>
        <ScrollReveal className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-7">
          {CATEGORIES.map(({ label, icon: Icon, href }) => (
            <Link key={label} href={href}>
              <Card className="relative items-center gap-2.5 rounded-lg py-6 text-center shadow-sm ring-border cursor-pointer transition-transform hover:-translate-y-0.5 hover:shadow-md">
                <span className="mx-auto flex size-11 items-center justify-center rounded-full border border-gold text-gold">
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <span className="text-sm font-medium text-foreground">{label}</span>
              </Card>
            </Link>
          ))}
        </ScrollReveal>
      </div>
    </section>
  );
}
