import type { NextConfig } from "next";

const config: NextConfig = {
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
