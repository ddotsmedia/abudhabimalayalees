
import type { NextConfig } from "next";
import withBundleAnalyzerInit from "@next/bundle-analyzer";
import * as path from "path";

// Optimization Phase 5 task 2 — `ANALYZE=true pnpm build` (or `pnpm
// build:analyze`) opens the real webpack/turbopack stats treemap;
// disabled by default so a normal `pnpm build` on the VPS never pays
// for it.
const withBundleAnalyzer = withBundleAnalyzerInit({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  /* config options here */
  // Registration Phase 3.1 — tesseract.js loads its worker/wasm/traineddata
  // assets via its own runtime require()/fetch logic, which Next's default
  // server bundling breaks (it tries to statically bundle those files).
  // Excluding it from bundling and requiring it directly at runtime instead
  // is tesseract.js's own documented Next.js integration approach.
  serverExternalPackages: ["tesseract.js"],
  // Optimization Phase 2 — this is what actually unblocks `next/image`
  // for this app's uploaded content. Every image component before this
  // phase used a plain `<img>` specifically because self-hosted (non-
  // Vercel) Next.js image optimization requires the `sharp` package to
  // be installed, and none existed anywhere in this repo until this
  // phase added it for upload-time compression (src/lib/image-
  // processing.ts) — the two concerns share that one dependency. No
  // `remotePatterns`/`domains` entry is needed for this app's own
  // `/uploads/...` URLs: those are same-origin relative paths, which
  // Next's image optimizer always treats as local regardless of this
  // config. `deviceSizes` matches task 3's literal mobile/tablet/desktop
  // breakpoints (400/800/1200) — Next merges these with `imageSizes` to
  // build each `<Image>`'s srcset. `formats` lists AVIF before WebP so a
  // browser that sends `Accept: image/avif` (most current browsers) gets
  // the smaller AVIF re-encode; WebP is still task 1's own literal
  // "if the browser supports it" fallback for everything else. Real
  // format/size negotiation happens per-request via Next's own
  // `/_next/image` route — this app doesn't pre-generate or store either
  // variant itself. See BLOCKERS.md.
  images: {
    deviceSizes: [400, 800, 1200],
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      {
        source: "/llh-registration",
        destination: "/adm-llh-privilege-card",
        statusCode: 301,
      },
    ];
  },
  // Optimization Phase 4 — these pages' server-rendered HTML shell is
  // identical for every viewer (SiteHeader's auth state and every list's
  // per-user visibility masking are both fetched client-side via separate,
  // uncached tRPC calls after hydration — see src/components/auth/user-
  // menu.tsx and the DirectoryBrowser/BusinessDirectoryBrowser/Classifieds
  // client components). That's what makes `public` safe here: this only
  // caches the document shell, never the personalized data fetched on top
  // of it. `/classifieds` is listed as an exact path (no `:path*`) since
  // only the list/search page itself was in scope — `/classifieds/new`,
  // `/classifieds/bulk` are protected, and `/classifieds/[id]` detail pages
  // weren't part of this task. Private routes get `no-cache` (not
  // `no-store`) so a back button can still show a bfcache/local copy but
  // every real navigation revalidates — matches middleware.ts's own
  // cookie-presence gate on the same prefixes.
  async headers() {
    return [
      {
        source: "/directory/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, must-revalidate",
          },
        ],
      },
      {
        source: "/business-directory/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, must-revalidate",
          },
        ],
      },
      {
        source: "/classifieds",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=300, must-revalidate",
          },
        ],
      },
      {
        source: "/dashboard/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-cache" }],
      },
      {
        source: "/profile/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-cache" }],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-cache" }],
      },
    ];
  },
};

// Explicitly disable Turbopack, use SWC instead
const nextConfig2 = {
  ...nextConfig,
  experimental: {
  },
};

export default withBundleAnalyzer(nextConfig2);
