import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Locale is resolved per request in src/i18n/request.ts (no URL prefix, no middleware).
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// The Docker build sets this to the API service name; local `next dev` defaults to localhost.
// Browser requests remain same-origin and Next forwards `/api/*` server-side.
const API_PROXY_TARGET = process.env.API_PROXY_TARGET ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Self-contained server in .next/standalone — the Dockerfile's runner stage copies it.
  output: "standalone",
  // The admin prompt playground waits for the AI: lyrics often 30-90 s, a full song several minutes
  // (music provider timeout defaults to 300 s). The dev proxy's default is 30 s.
  experimental: { proxyTimeout: 360_000 },
  // Server components fetch public data straight from the backend (src/lib/server-api.ts). Inline
  // the target at build time: the Docker runner stage does not set API_PROXY_TARGET.
  env: { API_PROXY_TARGET },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_PROXY_TARGET}/api/:path*` }];
  },
};

export default withNextIntl(nextConfig);
