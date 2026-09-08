'use client';

import { Bookmark } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { JobCard } from '@/components/jobs/job-card';
import { EventCard } from '@/components/events/event-card';
import { NewsCard } from '@/components/news/news-card';

// Phase 1 Bookmarks — mirrors MyBookingsView's page shape
// (Business Directory Phase 2.3 task 5's own precedent for a
// "/dashboard/my-*" page), but reuses the existing JobCard/EventCard/
// NewsCard grid presentation directly instead of hand-rolled rows,
// since all three already have a real card layout that doesn't need
// reinventing here.
export function MyBookmarksView() {
  const { data, isLoading } = trpc.bookmarks.getMyBookmarks.useQuery();

  const isEmpty = !isLoading && (!data || (data.jobs.length === 0 && data.events.length === 0 && data.news.length === 0));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">My Bookmarks</h1>
      <p className="mt-1 text-text-secondary">Jobs, events, and news you&apos;ve saved.</p>

      {isLoading ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))}
        </div>
      ) : isEmpty ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <Bookmark className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No bookmarks yet — save a job, event, or news post to see it here.</p>
        </div>
      ) : (
        <>
          {data!.jobs.length > 0 && (
            <section className="mt-8">
              <h2 className="font-heading text-lg font-semibold text-foreground">Jobs</h2>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data!.jobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            </section>
          )}

          {data!.events.length > 0 && (
            <section className="mt-8">
              <h2 className="font-heading text-lg font-semibold text-foreground">Events</h2>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data!.events.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            </section>
          )}

          {data!.news.length > 0 && (
            <section className="mt-8">
              <h2 className="font-heading text-lg font-semibold text-foreground">News</h2>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data!.news.map((post) => (
                  <NewsCard key={post.id} post={post} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
