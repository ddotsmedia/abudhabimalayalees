import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Registration Phase 3.1 — tesseract.js loads its worker/wasm/traineddata
  // assets via its own runtime require()/fetch logic, which Next's default
  // server bundling breaks (it tries to statically bundle those files).
  // Excluding it from bundling and requiring it directly at runtime instead
  // is tesseract.js's own documented Next.js integration approach.
  serverExternalPackages: ["tesseract.js"],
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
