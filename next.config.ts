import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Route changes run inside React <ViewTransition> (see SiteShell) instead of swapping instantly.
    viewTransition: true,
  },
};

export default nextConfig;
