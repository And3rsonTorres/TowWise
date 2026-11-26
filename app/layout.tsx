import type { Metadata, Viewport } from "next";
import { Providers } from "./providers";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const viewport: Viewport = {
  themeColor: "#0B1120",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://towwise.vercel.app"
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
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.className} min-h-screen bg-LightModeBG dark:bg-DarkModeBG bg-cover bg-no-repeat bg-center bg-fixed text-slate-100 selection:bg-teal-400 selection:text-slate-950 flex flex-col justify-between relative`}
      >
        {/* Full-screen contrast scrim to ensure crisp text readability over background photography */}
        <div className="fixed inset-0 bg-[#0B1120]/80 dark:bg-[#070C17]/85 pointer-events-none -z-10" />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
