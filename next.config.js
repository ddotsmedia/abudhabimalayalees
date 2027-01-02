/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  poweredByHeader: false,
  // Keep title, canonical and robots tags inside <head> for every visitor and crawler, not only known bots.
  htmlLimitedBots: /.*/,
  // Baseline security headers. The CSP is limited to directives that cannot break page scripts, maps or fonts.
  // Uploaded and private files are left out of the CSP rule: those routes send their own stricter policy.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        ],
      },
      {
        source: '/((?!uploads/|api/private-files/).*)',
        headers: [{ key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" }],
      },
    ];
  },
  // Legal placeholder URLs -> real pages (308); old LLH form URL -> the current form (301).
  async redirects() {
    return [
      { source: '/llh-registration', destination: '/adm-llh-privilege-card', statusCode: 301 },
      { source: '/privacy-policy', destination: '/privacy', permanent: true },
      { source: '/terms-of-service', destination: '/terms', permanent: true },
    ];
  },
};

module.exports = nextConfig;
