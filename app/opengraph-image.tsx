// Generates the social-share card shown when maponim.com is linked on
// Twitter/X, Facebook, LinkedIn, Slack, iMessage, etc. Next.js automatically
// wires this into the <meta property="og:image"> and <meta name="twitter:image">
// tags by virtue of the filename + location (app/opengraph-image.tsx).
//
// Size is the recommended 1200x630 for max compatibility (matches LinkedIn,
// Facebook, X large-summary cards). Renders at the edge runtime via Satori
// — the JSX subset accepts a narrow CSS dialect (no media queries, no class
// names, only inline styles; flexbox + absolute positioning are supported).

import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt =
  "Maponim — Turn your Google reviews into a website your customers love";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "linear-gradient(135deg, #1f8aa3 0%, #7a3edb 100%)",
          padding: 80,
          position: "relative",
          fontFamily:
            'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        }}
      >
        {/* Highlight blob (top-left, blurred) — matches the brand mark's
            radial highlight. Decorative. */}
        <div
          style={{
            position: "absolute",
            top: -180,
            left: -180,
            width: 600,
            height: 600,
            borderRadius: 300,
            background: "rgba(98, 192, 224, 0.45)",
            filter: "blur(80px)",
            display: "flex",
          }}
        />

        {/* Bottom-right soft pink wash for additional depth */}
        <div
          style={{
            position: "absolute",
            bottom: -200,
            right: -120,
            width: 500,
            height: 500,
            borderRadius: 250,
            background: "rgba(244, 114, 182, 0.25)",
            filter: "blur(80px)",
            display: "flex",
          }}
        />

        {/* Logo: gradient-bordered white circle + wordmark */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            position: "relative",
            zIndex: 1,
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              background: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.15)",
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                background:
                  "linear-gradient(135deg, #1f8aa3 0%, #7a3edb 100%)",
                display: "flex",
              }}
            />
          </div>
          <span
            style={{
              fontSize: 48,
              fontWeight: 600,
              color: "white",
              letterSpacing: "-0.02em",
            }}
          >
            Maponim
          </span>
        </div>

        {/* Spacer pushes the headline to the bottom */}
        <div style={{ flex: 1, display: "flex" }} />

        {/* Headline + subhead */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            position: "relative",
            zIndex: 1,
          }}
        >
          <div
            style={{
              fontSize: 78,
              color: "white",
              lineHeight: 1.05,
              fontWeight: 600,
              letterSpacing: "-0.025em",
              maxWidth: 1040,
              display: "flex",
            }}
          >
            Turn your Google reviews into a website your customers love.
          </div>
          <div
            style={{
              fontSize: 30,
              color: "rgba(255, 255, 255, 0.9)",
              marginTop: 28,
              maxWidth: 900,
              display: "flex",
            }}
          >
            Beautiful, mobile, ready in minutes — no design or code.
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
