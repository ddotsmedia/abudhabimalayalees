import { desc, eq } from 'drizzle-orm';
import { ABOUT } from '@/content/about';
import { PAGE_FAQS } from '@/content/page-faqs';
import { getSiteUrl } from '@/lib/sitemap';
import { db } from '@/server/db';
import { infoArticles } from '@/server/db/schema';

export const dynamic = 'force-dynamic';

// The long form of /llms.txt: the published guides in full, with their official sources. No member details.
export async function GET() {
  const site = getSiteUrl();
  const guides = await db.select().from(infoArticles).where(eq(infoArticles.status, 'published')).orderBy(desc(infoArticles.publishedAt)).limit(200);
  const faqs = [...ABOUT.faqs, ...Object.values(PAGE_FAQS).flatMap((p) => p.faqs)];
  const body = [
    '# Abudhabi Malayalees: guides and answers',
    '',
    `Short summary: ${site}/llms.txt`,
    '',
    '## Questions and answers',
    '',
    ...faqs.flatMap((f) => [`### ${f.q}`, '', f.a, '']),
    ...guides.flatMap((g) => [
      `## ${g.title}`,
      '',
      `Page: ${site}/info/${g.category}/${g.slug}`,
      ...(g.sourceUrl ? [`Source: ${g.sourceUrl}`] : []),
      ...(g.lastVerifiedAt ? [`Last checked: ${g.lastVerifiedAt.toISOString().slice(0, 10)}`] : []),
      '',
      g.content,
      '',
    ]),
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
