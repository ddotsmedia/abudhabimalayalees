/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // This is the ONLY Next config (next.config.ts was removed; see docs/CONFIG-RECONCILIATION.md).
  async redirects() {
    return [
      // Old URL of the LLH privilege card page.
      { source: '/llh-registration', destination: '/adm-llh-privilege-card', statusCode: 301 },
      // Legal placeholder URLs -> the real pages (308).
      { source: '/privacy-policy', destination: '/privacy', permanent: true },
      { source: '/terms-of-service', destination: '/terms', permanent: true },
    ];
  },
};

module.exports = nextConfig;
