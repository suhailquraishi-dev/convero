import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/Prose";

export const metadata: Metadata = {
  title: "Acceptable use",
  description: "What you may and may not use Convero for.",
  alternates: { canonical: "/acceptable-use" },
};

export default function AcceptableUse() {
  return (
    <ProsePage title="Acceptable use" subtitle="Fair use of a free tool. Last updated 5 December 2026.">
      <h2>Use Convero for files you have the right to use</h2>
      <p>
        Convero is for converting and editing your own files, or files you are allowed to copy and modify. Because the tools run on your device, Convero cannot
        see what you process, and you are responsible for how you use them.
      </p>
      <h2>Do not use Convero to</h2>
      <ul>
        <li>Infringe copyright or other rights, for example by removing protection from or converting content you are not allowed to copy.</li>
        <li>Create, process or share illegal content, including any content that sexually exploits children.</li>
        <li>Deceive or defraud people, for example by forging or altering documents to pass them off as genuine.</li>
        <li>Harass, threaten or invade the privacy of others.</li>
      </ul>
      <h2>Do not misuse the website</h2>
      <ul>
        <li>Do not try to disrupt, overload or gain unauthorised access to the site or its hosting.</li>
        <li>Do not scrape or copy the site in ways that harm it, or present it as your own service.</li>
        <li>Do not click on ads you are not interested in, or encourage others to, and do not use automated tools to load ads.</li>
      </ul>
      <h2>Reporting misuse</h2>
      <p>
        If you see the site being misused, tell us through the <Link href="/contact">contact page</Link>. These rules are part of the{" "}
        <Link href="/terms">terms of service</Link>.
      </p>
    </ProsePage>
  );
}
