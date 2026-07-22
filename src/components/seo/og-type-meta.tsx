import type { JSX } from 'react';

// SEO Phase 1.2 — a real `<meta property="og:type" content="...">` tag
// has no typed home in @types/react's own `MetaHTMLAttributes`
// (node_modules/@types/react/index.d.ts only declares `charSet`/
// `content`/`httpEquiv`/`media`/`name` on it — `property` isn't there,
// even though Next's own OpenGraph metadata resolver
// (node_modules/next/dist/lib/metadata/metadata.js) renders every one
// of its own og:* tags with exactly this attribute, just from plain
// untyped JS, not a strict-mode .tsx file). Rather than reach for a
// broad `any` on the whole element, this narrowly widens ONE typed
// prop object by intersection so the real HTML this renders (verified:
// react-dom passes arbitrary non-boolean attributes straight through to
// the DOM, same mechanism Next's own og:site_name/og:determiner/etc.
// tags already rely on) stays exactly what task 4 needs — a single,
// real `property="og:type"` attribute — while every other prop on this
// element (`content`) is still fully typed.
//
// Used by the two pages whose real og:type value (`business.business`,
// `product`) isn't in Next's typed `OpenGraphType` union — see
// `src/lib/metadata.ts`'s own og:type reconciliation comment for why
// `openGraph.type` and `other` were both real, checked, and rejected
// options before landing on this. React 19 natively hoists a `<meta>`
// rendered anywhere in a Server Component's tree into the real
// document `<head>`, so this can render at any point in the page body.
export function OgTypeMeta({ content }: { content: string }): JSX.Element {
  const props = { property: 'og:type', content } as JSX.IntrinsicElements['meta'] & { property: string };
  return <meta {...props} />;
}
