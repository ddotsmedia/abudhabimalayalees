import { safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';

/** One structured-data block. A builder that throws is skipped, never breaking the page. */
export function JsonLd({ build }: { build: () => object }) {
  const schema = safeBuildSchema(build);
  return schema ? <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(schema)} /> : null;
}
