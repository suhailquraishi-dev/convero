import type { Metadata } from "next";
import { EmbedShell } from "@/components/EmbedShell";

/**
 * The converter on its own origin, shown in an iframe on the site's pages (see lib/embed.ts).
 * No ads, analytics or other third-party script loads here, and the Content-Security-Policy in
 * next.config.ts lets this document connect to its own origin only.
 */
export const metadata: Metadata = {
  title: "Converter",
  robots: { index: false, follow: false },
};

export default function EmbedLayout({ children }: LayoutProps<"/embed">) {
  return (
    // Padding keeps the converter's shadow and focus rings inside the iframe; the page offsets it.
    <div id="embed-root" className="relative px-3 pb-6 pt-1">
      <EmbedShell />
      {children}
    </div>
  );
}
