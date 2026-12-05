import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/Prose";

export const metadata: Metadata = { title: "Terms of service", description: "Terms of use for Convero's free in-browser file tools.", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <ProsePage title="Terms of service" subtitle="The short version: use it fairly, and keep your own copies. Last updated 5 December 2026.">
      <h2>Using Convero</h2>
      <p>
        You may use Convero for free to convert and edit files you have the right to use. By using the site you agree to these terms and to the{" "}
        <Link href="/acceptable-use">acceptable use policy</Link>. If you do not agree, please do not use the site.
      </p>
      <h2>Your content</h2>
      <p>
        You keep all rights to your files. The tools run on your device, so Convero does not receive, store or claim any rights to them. You are responsible for
        making sure you are allowed to copy, convert or modify the files you use.
      </p>
      <h2>No warranty</h2>
      <p>
        Convero is provided as is and as available, without any warranty. Tools are tested before they are enabled, but conversions can differ from the
        original, for example when converting to a lossy format, and a tool may fail on some files or browsers. Keep your original files until you have checked
        the results.
      </p>
      <h2>Limitation of liability</h2>
      <p>
        To the extent the law allows, Convero is not liable for any loss of data, loss of profit or indirect loss arising from use of the site. Nothing in these
        terms limits liability that cannot be limited by law.
      </p>
      <h2>Advertising and third parties</h2>
      <p>
        Some pages may show ads from Google AdSense. Ads and the links in them are provided by third parties, and Convero is not responsible for their content
        or for the websites they lead to. See the <Link href="/privacy">privacy policy</Link> and <Link href="/cookies">cookie policy</Link>.
      </p>
      <h2>Availability</h2>
      <p>Tools may be changed, added or removed at any time. Planned tools are listed as coming later and are not available until they work.</p>
      <h2>Changes</h2>
      <p>
        These terms may change as the site changes, for example if accounts or server processing are added. The date at the top of this page shows the latest
        change. Questions can be sent through the <Link href="/contact">contact page</Link>.
      </p>
    </ProsePage>
  );
}
