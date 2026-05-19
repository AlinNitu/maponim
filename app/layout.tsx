import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Maponim — Turn reviews into a website your customers love",
  description:
    "Generate a high-converting one-page website for your restaurant, bar, or café from your Google reviews.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body>{children}</body>
    </html>
  );
}
