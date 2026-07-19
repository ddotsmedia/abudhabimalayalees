import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
};

export default nextConfig;
