import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
      },
    ],
  },
  // Old links from the earlier version of the site
  async redirects() {
    return [
      { source: '/returns', destination: '/policies/shipping-returns', permanent: true },
      { source: '/sign-in/:path*', destination: '/account/login', permanent: false },
      { source: '/sign-up/:path*', destination: '/account/login', permanent: false },
      { source: '/order/:num(BJ-[^/]+)', destination: '/track', permanent: false },
    ];
  },
};

export default nextConfig;