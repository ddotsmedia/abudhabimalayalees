import Link from 'next/link';
import { Newspaper, CalendarDays } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { BookmarkButton } from '@/components/bookmarks/bookmark-button';

export const NEWS_CATEGORY_LABELS: Record<string, string> = {
  news: 'News',
  events: 'Event Recap',
  announcements: 'Announcement',
  general: 'General',
  partnership: 'Partnership',
};

export function formatNewsDate(date: string | Date) {
  return new Date(date).toLocaleDateString('en-AE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

type NewsCardData = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  category: string;
  featuredImage: string | null;
  publishedAt: string | Date | null;
};

export function NewsCard({ post }: { post: NewsCardData }) {
  return (
    <div className="relative h-full">
      <BookmarkButton contentType="news" contentId={post.id} />
      <Link href={`/news/${post.slug}`}>
        <Card className="h-full overflow-hidden rounded-lg shadow-sm ring-border transition-transform hover:-translate-y-0.5 hover:shadow-md">
          {post.featuredImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against
            <img src={post.featuredImage} alt={post.title} loading="lazy" className="aspect-video w-full object-cover" />
          ) : (
            <div className="flex aspect-video w-full items-center justify-center bg-gold/10 text-gold">
              <Newspaper className="size-8" strokeWidth={1.5} />
            </div>
          )}
          <CardContent className="flex flex-col gap-2 py-4">
            <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-xs text-text-secondary">
              {NEWS_CATEGORY_LABELS[post.category] ?? post.category}
            </span>
            <p className="line-clamp-2 font-heading text-base font-semibold text-foreground">{post.title}</p>
            {post.excerpt && <p className="line-clamp-2 text-sm text-text-secondary">{post.excerpt}</p>}
            {post.publishedAt && (
              <span className="flex items-center gap-1.5 text-xs text-text-secondary">
                <CalendarDays className="size-3.5" />
                {formatNewsDate(post.publishedAt)}
              </span>
            )}
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}
