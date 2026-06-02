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
};

export default config;
