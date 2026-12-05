import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CommandPaletteProvider } from "@/components/CommandPalette";
import { ToastProvider } from "@/components/ui/toast";
import { ADSENSE_CLIENT, ADSENSE_SCRIPT_SRC, adsenseScriptLoading } from "@/lib/ads";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Convero: convert, compress and edit files in your browser",
    template: "%s | Convero",
  },
  description:
    "Convert images, PDFs, audio and data files right in your browser. No sign-up, and supported tools process files on your device.",
  openGraph: { siteName: "Convero", type: "website" },
  // AdSense site ownership verification. Harmless everywhere, so it is not gated.
  other: { "google-adsense-account": ADSENSE_CLIENT },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const adScript = adsenseScriptLoading();
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} antialiased`}>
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
      </body>
    </html>
  );
}
