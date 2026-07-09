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

const CATEGORIES = [
  { label: 'Doctors', icon: Stethoscope },
  { label: 'Jobs', icon: Briefcase },
  { label: 'Businesses', icon: Building2 },
  { label: 'Events', icon: CalendarDays },
  { label: 'Restaurants', icon: UtensilsCrossed },
  { label: 'Classifieds', icon: Tags },
  { label: 'News', icon: Newspaper },
];

export function PopularCategories() {
  return (
    <section className="px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-heading text-center text-2xl font-semibold text-foreground sm:text-3xl">
          Popular Categories
        </h2>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-7">
          {CATEGORIES.map(({ label, icon: Icon }) => (
            <Card
              key={label}
              className="cursor-pointer items-center gap-2.5 rounded-lg py-6 text-center shadow-sm ring-border transition-transform hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="mx-auto flex size-11 items-center justify-center rounded-full border border-gold text-gold">
                <Icon className="size-5" strokeWidth={1.75} />
              </span>
              <span className="text-sm font-medium text-foreground">{label}</span>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
