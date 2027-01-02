import { JsonLd } from '@/components/seo/json-ld';
import { PAGE_FAQS } from '@/content/page-faqs';
import { buildFaqSchema } from '@/lib/schema';

/** Visible questions and answers, with the same text as FAQ data for search engines and AI assistants. */
export function PageFaq({ page }: { page: keyof typeof PAGE_FAQS }) {
  const { faqs } = PAGE_FAQS[page];
  return (
    <section aria-labelledby="page-faq" className="mx-auto w-full max-w-3xl px-4 py-10 text-foreground sm:px-6">
      <h2 id="page-faq" className="font-heading text-2xl font-semibold">Common questions</h2>
      <div className="mt-4 space-y-2">
        {faqs.map((f) => (
          <details key={f.q} className="rounded-xl border border-border bg-card px-4 py-1">
            <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">{f.q}</summary>
            <p className="pb-3 text-text-secondary">{f.a}</p>
          </details>
        ))}
      </div>
      <JsonLd build={() => buildFaqSchema(faqs.map((f) => ({ question: f.q, answerText: f.a })))} />
    </section>
  );
}
