import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import ReactMarkdown from 'react-markdown';
import { CalendarDays, Newspaper } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { NEWS_CATEGORY_LABELS, formatNewsDate } from '@/components/news/news-card';
import { getServerCaller } from '@/lib/trpc/server';
import { getPageMetadata, getSiteUrl, resolveContentImage } from '@/lib/metadata';
import { JsonLd } from '@/components/seo/json-ld';
import { buildArticleSchema, buildBreadcrumbSchema } from '@/lib/schema';

// SEO Phase 1.1 — thin wrapper over the centralized getPageMetadata.
// `posts.metaTitle`/`metaDescription` (author-set SEO overrides that
// already existed on this table before this phase — confirmed via
// schema before writing this, see BLOCKERS.md) are preferred verbatim
// when set; getPageMetadata still truncates them defensively.
//
// SEO Phase 1.2 — `posts.featuredImage` (real, already-existing column —
// see metadata.ts's own note correcting this phase's initial recon,
// which had assumed news posts had no image field at all) resolved once
// via `resolveContentImage`; falls back to the shared generated image
// when unset.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const caller = await getServerCaller();
  const post = await caller.news.getBySlug({ slug }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!post) return getPageMetadata({ pageType: 'notFound', entityLabel: 'Article' });

  const image = await resolveContentImage(post.featuredImage);
  return getPageMetadata({
    pageType: 'newsArticle',
    title: post.title,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    excerpt: post.excerpt,
    content: post.content,
    category: post.category,
    tags: post.tags,
    path: `/news/${slug}`,
    image,
  });
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const caller = await getServerCaller();

  const post = await caller.news.getBySlug({ slug }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });

  if (!post) notFound();
  const image = await resolveContentImage(post.featuredImage);
  const siteUrl = getSiteUrl();

  return (
    <>
      <JsonLd
        build={() =>
          buildArticleSchema({
            type: 'NewsArticle',
            headline: post.title,
            description: post.excerpt,
            path: `/news/${slug}`,
            image,
            publishedAt: post.publishedAt,
            modifiedAt: post.updatedAt,
          })
        }
      />
      <JsonLd build={() => buildBreadcrumbSchema([{ name: 'News', url: `${siteUrl}/news` }, { name: post.title, url: `${siteUrl}/news/${slug}` }])} />
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <Link href="/news" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to news
          </Link>

          <article className="mt-6 flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
            {post.featuredImage ? (
              // eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against
              <img
                src={post.featuredImage}
                alt={post.title}
                className="-mx-6 -mt-6 aspect-video w-[calc(100%+3rem)] object-cover sm:-mx-8 sm:-mt-8 sm:w-[calc(100%+4rem)]"
              />
            ) : (
              <div className="-mx-6 -mt-6 flex aspect-video w-[calc(100%+3rem)] items-center justify-center bg-gold/10 text-gold sm:-mx-8 sm:-mt-8 sm:w-[calc(100%+4rem)]">
                <Newspaper className="size-10" strokeWidth={1.5} />
              </div>
            )}

            <span className="w-fit rounded-full bg-muted px-2.5 py-1 text-xs text-text-secondary">
              {NEWS_CATEGORY_LABELS[post.category] ?? post.category}
            </span>
            <h1 className="font-heading text-2xl font-semibold text-foreground">{post.title}</h1>
            {post.publishedAt && (
              <span className="flex items-center gap-1.5 text-sm text-text-secondary">
                <CalendarDays className="size-4" />
                {formatNewsDate(post.publishedAt)}
              </span>
            )}

            <div
              className="text-sm leading-relaxed text-foreground/90
                [&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:font-heading [&_h1]:text-xl [&_h1]:font-semibold [&_h1]:text-foreground
                [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:font-heading [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground
                [&_h3]:mt-3 [&_h3]:mb-2 [&_h3]:font-heading [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground
                [&_p]:mb-3
                [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5
                [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5
                [&_a]:text-gold [&_a]:underline
                [&_blockquote]:border-l-2 [&_blockquote]:border-gold [&_blockquote]:pl-3 [&_blockquote]:text-text-secondary
                [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs"
            >
              {/* the page title is the only H1 */}
              <ReactMarkdown components={{ h1: 'h2' }}>{post.content}</ReactMarkdown>
            </div>
          </article>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
