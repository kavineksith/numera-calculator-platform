import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // BLD-02 fix: builds must fail on TypeScript errors (was ignoreBuildErrors: true).
  typescript: {
    ignoreBuildErrors: false,
  },
  // BLD-02 fix: re-enable React development-mode checks (was false).
  reactStrictMode: true,
  // Packaging (AppImage): the production server normally persists its full
  // route cache to .next/server/route-cache on first render. Inside an
  // AppImage the payload sits on a read-only squashfs mount, so disk cache
  // writes must be disabled; the in-memory cache still serves every request
  // and the only trade-off is re-rendering the app shell after a restart.
  experimental: {
    isrFlushToDisk: false,
  },
};

export default nextConfig;
