import { ProseMarkdown } from '@/components/ui/prose-markdown';
import { translate } from '@/lib/i18n/translate';
import type { Locale } from '@/lib/i18n/dictionaries';

type AboutData = {
  companyDescription: string | null;
  companyMission: string | null;
  companyVision: string | null;
  companyValues: string[];
  aboutHistory: string | null;
};

// Business Directory Phase 11.1 task 3 -- "/business-directory/[id]
// shows 'About' section (expandable/tab)." A native <details>/
// <summary> element, not a new Tabs primitive -- no Tabs component
// exists anywhere in this codebase (checked before building this), and
// <details> is the standard HTML idiom for "expandable section,"
// accessible and interactive with zero JS. Renders nothing at all
// (same "only render if there's something to show" convention as the
// case-studies/products teasers on this same page) unless at least one
// field is actually filled in -- most businesses that existed before
// this phase have none of these fields yet.
//
// Task 3's own "history timeline if provided" is rendered as a single
// prose narrative ("Our Story"), not a multi-entry dated timeline --
// task 1's own migration spec is a single `about_history text` column,
// not a structured list of milestones, so there's no real data to back
// a timeline UI with. See BLOCKERS.md.
//
// Task 4's "support bold/italic/links... or basic Markdown" is the
// existing `ProseMarkdown` component (Registration/Business Directory
// precedent, already used by case studies and /news), applied to every
// field here -- no new rich-text library needed.
// SEO Phase 7.1 -- `locale` is optional (defaults to English) so every
// other caller of this component (none currently pass one) keeps working
// unchanged; `business-directory/[id]/page.tsx` passes its own
// `?lang=`-resolved locale so this section's headings genuinely respond
// to the hreflang alternate URLs, not just the site-wide cookie.
export function BusinessAboutSection({
  business,
  businessName,
  locale = 'en',
}: {
  business: AboutData;
  businessName: string;
  locale?: Locale;
}) {
  const hasContent =
    !!business.companyDescription || !!business.companyMission || !!business.companyVision || business.companyValues.length > 0 || !!business.aboutHistory;
  if (!hasContent) return null;

  return (
    <details open className="mt-4 rounded-lg border border-border bg-card shadow-sm">
      {/* SEO Phase 5.1 -- <summary>'s content model allows exactly one heading
          element as its sole child (HTML spec exception for this element), so
          this stays a real <h2> instead of a <summary> with heading-styled text
          that screen readers/heading-outline tools never actually saw as one. */}
      <summary className="cursor-pointer select-none px-6 py-4">
        <h2 className="inline font-heading text-lg font-semibold text-foreground">
          {translate(locale, 'businessDirectory.about', { name: businessName })}
        </h2>
      </summary>
      <div className="flex flex-col gap-5 border-t border-border px-6 py-5">
        {business.companyDescription && <ProseMarkdown content={business.companyDescription} />}

        {(business.companyMission || business.companyVision) && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {business.companyMission && (
              <div>
                <h3 className="mb-1 font-heading text-sm font-semibold text-gold">{translate(locale, 'businessDirectory.mission')}</h3>
                <ProseMarkdown content={business.companyMission} />
              </div>
            )}
            {business.companyVision && (
              <div>
                <h3 className="mb-1 font-heading text-sm font-semibold text-gold">{translate(locale, 'businessDirectory.vision')}</h3>
                <ProseMarkdown content={business.companyVision} />
              </div>
            )}
          </div>
        )}

        {business.companyValues.length > 0 && (
          <div>
            <h3 className="mb-2 font-heading text-sm font-semibold text-foreground">{translate(locale, 'businessDirectory.ourValues')}</h3>
            <div className="flex flex-wrap gap-1.5">
              {business.companyValues.map((value) => (
                <span key={value} className="inline-flex items-center rounded-full bg-gold/10 px-2.5 py-1 text-xs font-medium text-gold">
                  {value}
                </span>
              ))}
            </div>
          </div>
        )}

        {business.aboutHistory && (
          <div>
            <h3 className="mb-1 font-heading text-sm font-semibold text-foreground">{translate(locale, 'businessDirectory.ourStory')}</h3>
            <ProseMarkdown content={business.aboutHistory} />
          </div>
        )}
      </div>
    </details>
  );
}
