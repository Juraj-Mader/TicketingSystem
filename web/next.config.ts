import type { NextConfig } from "next";
import { securityHeaders } from "./lib/securityHeaders";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders({
          isDev: process.env.NODE_ENV === "development",
          apiBaseUrl: process.env.NEXT_PUBLIC_DATA_MODE === "live" ? process.env.NEXT_PUBLIC_API_BASE_URL : undefined,
        }),
      },
    ];
  },
};

export default nextConfig;
