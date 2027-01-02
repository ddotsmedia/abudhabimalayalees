import Link from 'next/link';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import ReactMarkdown from 'react-markdown';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { JsonLd } from '@/components/seo/json-ld';
import { buildArticleSchema, buildBreadcrumbSchema } from '@/lib/schema';
import { getSiteUrl } from '@/lib/metadata';
import { pageMetadata } from '@/lib/page-metadata';
import { ShareButton } from '@/components/ui/share-button';
import { getServerCaller } from '@/lib/trpc/server';
import { getInfoCategory } from '@/lib/info-categories';
import { formatInfoDate } from '@/components/info/info-card';
import { InfoDisclaimer } from '@/components/info/info-disclaimer';

async function loadGuide(slug: string) {
  const caller = await getServerCaller();
  return caller.info.getBySlug({ slug }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
}

function isHttps(value: string | null): value is string {
  if (!value) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ category: string; slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = await loadGuide(slug);
  if (!guide) return { title: 'Guide not found | Abudhabi Malayalees' };
  return pageMetadata({
    title: guide.metaTitle ?? guide.title,
    description: guide.metaDescription ?? guide.summary ?? `${guide.title}: a guide for Malayalees in Abu Dhabi.`,
    path: `/info/${guide.category}/${guide.slug}`,
  });
}

export default async function InfoArticlePage({ params }: { params: Promise<{ category: string; slug: string }> }) {
  const { category, slug } = await params;
  const guide = await loadGuide(slug);
  if (!guide || guide.category !== category) notFound();

  const categoryInfo = getInfoCategory(guide.category);
  const requestHeaders = await headers();
  const host = requestHeaders.get('host') ?? 'abudhabimalayalees.com';
  const shareUrl = `https://${host}/info/${guide.category}/${guide.slug}`;
  const sourceHost = isHttps(guide.sourceUrl) ? new URL(guide.sourceUrl).hostname : null;

  const path = `/info/${guide.category}/${guide.slug}`;
  const siteUrl = getSiteUrl();

  return (
    <>
      <JsonLd
        build={() =>
          buildArticleSchema({
            type: 'Article',
            headline: guide.title,
            description: guide.summary,
            path,
            image: null,
            publishedAt: guide.publishedAt,
            modifiedAt: guide.lastVerifiedAt,
            language: guide.language,
            source: sourceHost && guide.sourceUrl ? { name: guide.sourceName ?? sourceHost, url: guide.sourceUrl } : null,
          })
        }
      />
      <JsonLd
        build={() =>
          buildBreadcrumbSchema([
            { name: 'Info Hub', url: `${siteUrl}/info` },
            { name: categoryInfo?.label ?? guide.category, url: `${siteUrl}/info/${guide.category}` },
            { name: guide.title, url: `${siteUrl}${path}` },
          ])
        }
      />
      <div className="print:hidden">
        <SiteHeader />
      </div>
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
          <Link href={`/info/${guide.category}`} className="inline-flex min-h-11 items-center text-sm text-gold hover:underline print:hidden">
            &larr; {categoryInfo?.label ?? 'Info Hub'}
          </Link>

          <article className="mt-6 flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
            {guide.stale && (
              <p className="flex items-start gap-2 rounded-lg border border-error/40 bg-error/10 p-3 text-sm text-foreground">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-error" />
                May be out of date. This guide was last verified more than 12 months ago. Check the official source.
              </p>
            )}

            {guide.kind === 'community_tip' ? (
              <span className="w-fit rounded-full bg-gold/15 px-2.5 py-1 text-xs font-medium text-gold">
                Community tip, not official information
              </span>
            ) : (
              <span className="w-fit rounded-full bg-muted px-2.5 py-1 text-xs text-text-secondary">Verified guide</span>
            )}

            <h1 className="font-heading text-2xl font-semibold text-foreground">{guide.title}</h1>
            {guide.summary && <p className="text-sm text-text-secondary">{guide.summary}</p>}

            <p className="text-sm text-text-secondary">
              {guide.lastVerifiedAt ? `Last verified: ${formatInfoDate(guide.lastVerifiedAt)}` : 'Not yet verified'}
            </p>

            {sourceHost && (
              <p className="flex flex-wrap items-center gap-1.5 text-sm text-foreground">
                Source: {guide.sourceName ?? sourceHost}
                <a
                  href={guide.sourceUrl ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-gold underline"
                >
                  {sourceHost}
                  <ExternalLink className="size-3.5" />
                </a>
              </p>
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
                [&_blockquote]:border-l-2 [&_blockquote]:border-gold [&_blockquote]:pl-3 [&_blockquote]:text-text-secondary"
            >
              {/* the page title is the only H1 */}
              <ReactMarkdown components={{ h1: 'h2' }}>{guide.content}</ReactMarkdown>
            </div>

            <div className="print:hidden">
              <ShareButton url={shareUrl} title={guide.title} text={guide.summary ?? undefined} />
            </div>
          </article>

          <div className="mt-6">
            <InfoDisclaimer />
          </div>
        </div>
      </main>
      <div className="print:hidden">
        <SiteFooter />
      </div>
    </>
  );
}
