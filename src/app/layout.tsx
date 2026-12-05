import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { Suspense } from "react";
import { Telemetry } from "@/components/Telemetry";
import { CommandPaletteProvider } from "@/components/CommandPalette";
import { ToastProvider } from "@/components/ui/toast";
import { ADSENSE_CLIENT, ADSENSE_SCRIPT_SRC, adsenseScriptLoading } from "@/lib/ads";
import { SITE_URL } from "@/lib/site";
import { BUILD_ID } from "@/lib/build";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Convero: convert, compress and edit files in your browser",
    template: "%s | Convero",
  },
  description:
    "Convert images, PDFs, audio and data files right in your browser. No sign-up, and supported tools process files on your device.",
  openGraph: { siteName: "Convero", type: "website" },
  // Vercel preview deploys must not compete with production in search results.
  ...(process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production" ? { robots: { index: false, follow: false } } : {}),
  // AdSense site ownership verification. Harmless everywhere, so it is not gated.
  // "convero-build": release version and short commit, to see which version a deployment serves.
  other: { "google-adsense-account": ADSENSE_CLIENT, "convero-build": BUILD_ID },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const adScript = adsenseScriptLoading();
  return (
    <html lang="en" className={`${manrope.variable} antialiased`}>
      <head>
        {/* Google AdSense in the head only when NEXT_PUBLIC_ADSENSE_SCRIPT=head (review period). Otherwise ad units load it themselves. Rules are in lib/ads.ts. */}
        {adScript === "head" && <script async src={ADSENSE_SCRIPT_SRC} crossOrigin="anonymous" />}
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-btn focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to content
        </a>
        <ToastProvider>
          <CommandPaletteProvider>{children}</CommandPaletteProvider>
        </ToastProvider>
        <Suspense fallback={null}>
          <Telemetry />
        </Suspense>
      </body>
    </html>
  );
}
