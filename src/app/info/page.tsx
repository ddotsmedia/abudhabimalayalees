import Link from 'next/link';
import { pageMetadata } from '@/lib/page-metadata';
import { Search } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { InfoCard } from '@/components/info/info-card';
import { InfoDisclaimer } from '@/components/info/info-disclaimer';

export const metadata = pageMetadata({
  title: 'Abu Dhabi Guides for Malayalees',
  description: 'Practical guides for Malayalee newcomers and residents in Abu Dhabi: visas, housing, transport, health and more, with official sources.',
  path: '/info',
});

export default async function InfoHubPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const query = q?.trim() ?? '';
  const caller = await getServerCaller();

  const [categories, recent, results] = await Promise.all([
    caller.info.categories(),
    query ? Promise.resolve(null) : caller.info.list({ limit: 6 }),
    query ? caller.info.list({ q: query, limit: 24 }) : Promise.resolve(null),
  ]);

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
          <section className="flex flex-col gap-3">
            <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">Abu Dhabi Info Hub</h1>
            <p className="text-sm text-text-secondary sm:text-base">
              Practical, checked guides for arriving, living and working in Abu Dhabi.
            </p>
            <form action="/info" method="get" role="search" className="mt-2 flex gap-2">
              <label htmlFor="info-search" className="sr-only">
                Search guides
              </label>
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
                <input
                  id="info-search"
                  name="q"
                  defaultValue={query}
                  placeholder="Search guides, e.g. visa, rent"
                  className="h-11 w-full rounded-lg border border-border bg-card pr-3 pl-9 text-sm text-foreground"
                />
              </div>
              <button type="submit" className="h-11 rounded-lg bg-gold px-4 text-sm font-medium text-gold-foreground hover:bg-gold/85">
                Search
              </button>
            </form>
          </section>

          <div className="mt-6">
            <InfoDisclaimer />
          </div>

          {results ? (
            <section className="mt-8 flex flex-col gap-3">
              <p className="text-sm text-text-secondary">
                {results.items.length} result{results.items.length === 1 ? '' : 's'} for &ldquo;{query}&rdquo;
              </p>
              {results.items.length === 0 && <p className="text-sm text-text-secondary">No guides here yet.</p>}
              {results.items.map((item) => (
                <InfoCard key={item.id} item={item} />
              ))}
            </section>
          ) : (
            <>
              <section className="mt-8">
                <h2 className="font-heading text-lg font-semibold text-foreground">Browse by topic</h2>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {categories.map((category) => (
                    <Link
                      key={category.slug}
                      href={`/info/${category.slug}`}
                      className="flex items-center justify-between rounded-lg border border-border bg-card p-4 text-sm font-medium text-foreground shadow-sm hover:border-gold"
                    >
                      <span>{category.label}</span>
                      <span className="text-xs text-text-secondary">{category.count}</span>
                    </Link>
                  ))}
                </div>
              </section>

              <section className="mt-10">
                <h2 className="font-heading text-lg font-semibold text-foreground">Recently updated</h2>
                <div className="mt-3 flex flex-col gap-3">
                  {recent?.items.length === 0 && <p className="text-sm text-text-secondary">No guides here yet.</p>}
                  {recent?.items.map((item) => (
                    <InfoCard key={item.id} item={item} />
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
