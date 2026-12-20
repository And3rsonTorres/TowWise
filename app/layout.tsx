import type { Metadata, Viewport } from "next";
import { Providers } from "./providers";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1120" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://tow-wise.vercel.app"
  ),
  title: "TowWise · Vehicle Towing Capacity & Safety Advisor",
  description:
    "TowWise provides accurate vehicle towing capacities, US VIN decoding via NHTSA, 3-tier sticker scanning, WDH leveling simulation, and 80% rule safety calculations.",
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "TowWise · Vehicle Towing Capacity & Safety Advisor",
    description:
      "Accurate vehicle towing capacities, door-jamb payload scanning, WDH leveling simulation, and 80% continuous safety calculations — 100% offline.",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "TowWise Towing Telemetry & Safety Suite",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "TowWise",
  },
  other: {
    "color-scheme": "light dark",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.className} min-h-screen bg-canvas text-ink selection:bg-teal-400 selection:text-slate-950 flex flex-col justify-between relative isolate transition-colors duration-300`}
      >
        {/* Subtle ambient teal glow on a clean solid canvas — zero photographic clutter */}
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none -z-10 bg-[radial-gradient(ellipse_75%_45%_at_50%_-8%,rgba(15,118,110,0.07),transparent_65%)] dark:bg-[radial-gradient(ellipse_75%_45%_at_50%_-8%,rgba(45,212,191,0.10),transparent_65%)]"
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
