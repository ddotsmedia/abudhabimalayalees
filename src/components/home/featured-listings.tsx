import Link from 'next/link';
import { Building2, CalendarHeart, Newspaper, Stethoscope } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatEventDate } from '@/components/events/event-card';
import { getServerCaller } from '@/lib/trpc/server';

const STATIC_LISTINGS = [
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
];

// The "Upcoming Events" card was static/placeholder text through Phase 1
// (see BLOCKERS.md) — now pulls the soonest real published upcoming event
// via events.list, same tRPC call the /events page itself makes. "Latest
// News" added the same way once News shipped (see BLOCKERS.md) — this
// section is exactly the homepage's "Events/News" spot the News brief
// asked about, so it gets the same real-data treatment Events already got
// rather than staying a category-card link alone.
export async function FeaturedListings() {
  const caller = await getServerCaller();
  const [upcoming, latestNews] = await Promise.all([
    caller.events.list({ page: 1, when: 'upcoming' }),
    caller.news.list({ page: 1 }),
  ]);
  const next = upcoming.items[0];
  const post = latestNews.items[0];

  const eventsCard = next
    ? {
        title: 'Upcoming Events',
        description: `${next.title} — ${formatEventDate(next.startDate)}${
          upcoming.total > 1 ? ` (+${upcoming.total - 1} more upcoming)` : ''
        }`,
        href: `/events/${next.id}`,
      }
    : {
        title: 'Upcoming Events',
        description: 'No upcoming events scheduled right now — check back soon.',
        href: '/events',
      };

  const newsCard = post
    ? {
        title: 'Latest News',
        description: post.excerpt || post.title,
        href: `/news/${post.slug}`,
      }
    : {
        title: 'Latest News',
        description: 'No news posted yet — check back soon.',
        href: '/news',
      };

  return (
    <section className="bg-muted/50 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-heading text-center text-2xl font-semibold text-foreground sm:text-3xl">
          Featured Listings
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATIC_LISTINGS.map(({ icon: Icon, title, description }) => (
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

          <Card className="rounded-lg shadow-sm ring-border">
            <CardHeader>
              <span className="mb-2 flex size-11 items-center justify-center rounded-full bg-gold/10 text-gold">
                <CalendarHeart className="size-5" strokeWidth={1.75} />
              </span>
              <CardTitle className="font-heading text-lg">{eventsCard.title}</CardTitle>
              <CardDescription>{eventsCard.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="link" render={<Link href={eventsCard.href} />} className="h-auto p-0 text-gold">
                View Details &rarr;
              </Button>
            </CardContent>
          </Card>

          <Card className="rounded-lg shadow-sm ring-border">
            <CardHeader>
              <span className="mb-2 flex size-11 items-center justify-center rounded-full bg-gold/10 text-gold">
                <Newspaper className="size-5" strokeWidth={1.75} />
              </span>
              <CardTitle className="font-heading text-lg">{newsCard.title}</CardTitle>
              <CardDescription>{newsCard.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="link" render={<Link href={newsCard.href} />} className="h-auto p-0 text-gold">
                View Details &rarr;
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
