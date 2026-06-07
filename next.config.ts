import type { NextConfig } from "next";

const config: NextConfig = {
  // ffmpeg-static resolves its binary path via __dirname, which the bundler
  // rewrites — keep it external so the path stays correct at runtime (boomerang
  // loop in the build route's after() step).
  serverExternalPackages: ["ffmpeg-static"],
  // Force the binary into the serverless function bundle on Vercel deploys.
  outputFileTracingIncludes: {
    "/api/businesses/[id]/build": ["./node_modules/ffmpeg-static/**"],
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "maps.googleapis.com" },
      // Supabase Storage CDN — public site-media bucket.
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  async headers() {
    // Baseline security headers applied to every response. Deliberately no
    // strict CSP here yet: generated sites use inline styles + Google Maps
    // embeds, so a real CSP needs its own scoped pass. These are the safe,
    // high-value defaults that don't risk breaking rendering.
    return [
      {
        source: "/:path*",
        headers: [
          // Force HTTPS for two years, including subdomains. Vercel terminates
          // TLS; this prevents downgrade/strip on the customer-domain sites too.
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          // Block MIME sniffing.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Disallow framing of app pages (clickjacking). Public /s/ sites are
          // standalone pages; we don't embed our own app in iframes.
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // Don't leak full URLs (which can carry slugs/params) to third parties.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Drop powerful browser features we never use.
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default config;
