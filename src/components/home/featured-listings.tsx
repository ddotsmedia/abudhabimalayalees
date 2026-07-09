import { Building2, CalendarHeart, Stethoscope } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const LISTINGS = [
  {
    icon: Stethoscope,
    title: 'Community Health Directory',
    description: 'Trusted Malayalee doctors and clinics across Abu Dhabi, organised by specialty.',
  },
  {
    icon: Building2,
    title: 'Business Directory',
    description: 'Restaurants, services and shops run by the community — verified and rated.',
  },
  {
    icon: CalendarHeart,
    title: 'Upcoming Events',
    description: 'Onam, cultural nights and community gatherings happening near you.',
  },
];

export function FeaturedListings() {
  return (
    <section className="bg-muted/50 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-heading text-center text-2xl font-semibold text-foreground sm:text-3xl">
          Featured Listings
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LISTINGS.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="rounded-lg shadow-sm ring-border">
              <CardHeader>
                <span className="mb-2 flex size-11 items-center justify-center rounded-full bg-gold/10 text-gold">
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <CardTitle className="font-heading text-lg">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="link" className="h-auto p-0 text-gold">
                  View Details &rarr;
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
