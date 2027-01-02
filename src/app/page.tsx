import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ForbiddenBanner } from '@/components/forbidden-banner';
import { V2Home } from '@/components/v2/v2-home';
import { getSetting } from '@/lib/settings';
import { getPageMetadata, resolveContentImage } from '@/lib/metadata';
import { buildOrganizationSchema, buildWebSiteSchema, safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';
import { JsonLd } from '@/components/seo/json-ld';
import { SITE_INFO } from '@/lib/site-info';

export const metadata = getPageMetadata({ pageType: 'homepage' });

export default async function Home() {
  // SEO Phase 7.5 — Organization schema, homepage only. Reuses the same
  // admin-editable `site_config:*` settings SiteFooter.tsx already
  // reads (no second, hand-copied config) and the same real
  // `resolveContentImage` helper every other page's own `og:image`
  // resolution already uses for the real, un-distorted `/logo.jpeg`
  // asset (see schema.ts's own `buildOrganizationSchema` header comment
  // for why this is NOT forced to the brief's literal "1200x630" — that
  // size belongs to a different asset with a different purpose).
  const [tagline, contactEmail, contactPhone, logo] = await Promise.all([
    getSetting('site_config:tagline'),
    getSetting('site_config:contact_email'),
    getSetting('site_config:contact_phone'),
    resolveContentImage('/logo.jpeg'),
  ]);
  const jsonLd = safeBuildSchema(() =>
    buildOrganizationSchema({
      logo,
      tagline,
      contactEmail: contactEmail || null,
      contactPhone: contactPhone || SITE_INFO.adminContactPhone,
    })
  );

  return (
    <>
      <SiteHeader />
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(jsonLd)} />}
      <JsonLd build={buildWebSiteSchema} />
      <Suspense fallback={null}>
        <ForbiddenBanner />
      </Suspense>
      <V2Home />
      <SiteFooter />
    </>
  );
}
