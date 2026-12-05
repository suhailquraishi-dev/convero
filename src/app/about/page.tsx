import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/Prose";
import { AVAILABLE_TOOLS, LIVE_CATEGORIES } from "@/lib/registry";

export const metadata: Metadata = {
  title: "About",
  description: "What Convero is, how its tools work in your browser, and how it is funded.",
  alternates: { canonical: "/about" },
};

export default function About() {
  const categories = LIVE_CATEGORIES.map((c) => c.label.toLowerCase());
  return (
    <ProsePage title="About Convero" subtitle="File tools that run in your browser.">
      <h2>What Convero does</h2>
      <p>
        Convero is a set of {AVAILABLE_TOOLS.length} free tools for converting and editing {categories.slice(0, -1).join(", ")} and {categories.at(-1)} files. You
        open a tool, add your files, choose a few options and download the result. There is no account and no sign-up.
      </p>
      <h2>How it works</h2>
      <p>
        Every tool you can use today runs entirely in your web browser. The code is downloaded with the page, and your files are read and converted on your own
        computer or phone. Files are not uploaded to a server, so Convero never receives, stores or deletes them. <Link href="/security">File processing and
        security</Link> explains this in detail, including how to check it yourself.
      </p>
      <p>
        Because the work happens on your device, speed and the largest file you can handle depend on your device and browser. Each tool page lists its own
        limitations.
      </p>
      <h2>What is coming</h2>
      <p>
        Some formats, such as video, office documents and fonts, are planned but not available yet. They appear on the <Link href="/tools">tools page</Link> as
        &ldquo;Coming later&rdquo; and have no pages of their own until they work.
      </p>
      <h2>How Convero is funded</h2>
      <p>
        Convero may show a small number of clearly labelled ads from Google AdSense on some pages to cover its costs. Ads are never placed inside the converter,
        next to upload or download buttons, or on policy pages. See the <Link href="/privacy">privacy policy</Link> and <Link href="/cookies">cookie policy</Link>{" "}
        for what that means for you.
      </p>
      <h2>Contact</h2>
      <p>
        Questions, bug reports and suggestions are welcome. See <Link href="/contact">contact and support</Link>.
      </p>
    </ProsePage>
  );
}
