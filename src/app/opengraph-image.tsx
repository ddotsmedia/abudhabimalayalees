import { ImageResponse } from 'next/og';

// SEO Phase 1.2 task 4 — the ONE shared generated Open Graph fallback
// image for this whole app (task's own "keep it to ONE shared generated
// fallback unless there's a real need for more" instruction). Served by
// Next's native `opengraph-image` file convention at this root segment,
// so it automatically cascades as the default `og:image` for every route
// that doesn't explicitly set its own `openGraph.images` — and is also
// the literal image `src/lib/metadata.ts`'s own `getFallbackImage()`
// points every jobs/news/homepage/list-page/no-image-business-or-member/
// classified `og:image` at directly (`${siteUrl}/opengraph-image`),
// rather than relying on the implicit cascade for those routes, since
// they explicitly set `openGraph.images` themselves.
//
// Real 1200x630, not a hardcoded label pretending to be one — `size`
// below is what `ImageResponse` actually renders at, verified live via
// curl + a real image-dimension check after deploy (see BLOCKERS.md).
//
// Colors are this app's own real brand tokens (`src/app/globals.css`
// `:root` — `--background`, `--foreground`, `--gold`, `--gold-text`),
// not invented ones. Deliberately simple (task's own "keep the design
// simple" instruction): site name + a one-line tagline + a plain gold
// accent bar, no external fonts/images/network calls — `ImageResponse`
// runs per-request and this file has no reason to depend on anything
// beyond its own inline styles.

export const alt = 'Abu Dhabi Malayalees';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FAF8F4',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 18,
            display: 'flex',
            backgroundColor: '#0066CC',
          }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 140,
            height: 140,
            borderRadius: '50%',
            backgroundColor: '#0066CC',
            marginBottom: 40,
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: 64,
              fontWeight: 700,
              color: '#1E1E1E',
            }}
          >
            ADM
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 64,
            fontWeight: 700,
            color: '#1E1E1E',
            textAlign: 'center',
          }}
        >
          Abu Dhabi Malayalees
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 20,
            fontSize: 30,
            color: '#7A5D1A',
            textAlign: 'center',
          }}
        >
          Directory · Classifieds · Jobs · News · Community
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 18,
            display: 'flex',
            backgroundColor: '#0066CC',
          }}
        />
      </div>
    ),
    { ...size }
  );
}
