import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Signed-in routes deliberately render a skeleton until the browser has restored the Firebase
    // session (the token only exists client-side), so their page segments can't be part of the
    // prerendered shell and the default per-page instant-navigation check (dev-only) would flag
    // every one of them. Validate only segments that opt in with `export const instant = true`
    // (the public landing and auth pages). This setting does not change prerendering or the build.
    instantInsights: { validationLevel: "manual-warning" },
  },
  images: {
    // API media lives on the Zolie file host as presigned URLs (they expire after an hour).
    // <RemoteImage> / <UserAvatar> load them `unoptimized`; this pattern allows next/image either way.
    remotePatterns: [{ protocol: "https", hostname: "zolie-files.ditarector.tech" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default nextConfig
