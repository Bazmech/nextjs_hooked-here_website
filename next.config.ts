import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    serverActions: {
      // Raw multipart body is larger than the file; leave headroom over MAX_UPLOAD_BYTES.
      bodySizeLimit: "20mb",
    },
    // Proxy buffers the body for clerkMiddleware; truncation yields empty/corrupt uploads.
    proxyClientMaxBodySize: "20mb",
  },
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["sharp", "exifr"],
  env: {
    NEXT_PUBLIC_CLERK_SIGN_IN_URL: "/sign-in",
    NEXT_PUBLIC_CLERK_SIGN_UP_URL: "/sign-up",
    NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL: "/log",
    NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL: "/log",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withSentryConfig(nextConfig, {
  org: "me-or0",
  project: "hooked-here",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
});
