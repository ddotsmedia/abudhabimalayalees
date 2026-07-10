import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
