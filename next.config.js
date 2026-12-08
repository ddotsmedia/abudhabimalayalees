/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // NOTE: next.config.js takes precedence over next.config.ts, so only THIS file is active in the Docker build
  // (see docs/WORK-QUEUE.md: the .ts config is currently ignored). Legal placeholder URLs -> real pages (308).
  async redirects() {
    return [
      { source: '/privacy-policy', destination: '/privacy', permanent: true },
      { source: '/terms-of-service', destination: '/terms', permanent: true },
    ];
  },
};

module.exports = nextConfig;
