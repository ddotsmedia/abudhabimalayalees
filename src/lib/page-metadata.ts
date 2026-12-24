import type { Metadata } from 'next';

const SITE = 'Abu Dhabi Malayalees';

/**
 * Metadata for a fixed page. Fills Open Graph and Twitter too: a page that sets only `title` inherits the
 * homepage's share title, so links sent on WhatsApp would all look like the homepage.
 */
export function pageMetadata({ title, description, path, noindex }: { title: string; description: string; path: string; noindex?: boolean }): Metadata {
  const full = title.includes(SITE) ? title : `${title} | ${SITE}`;
  const images = [{ url: '/opengraph-image', width: 1200, height: 630 }];
  return {
    title: full,
    description,
    alternates: { canonical: path },
    openGraph: { title: full, description, url: path, siteName: SITE, type: 'website', locale: 'en_US', images },
    twitter: { card: 'summary_large_image', title: full, description, images },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
