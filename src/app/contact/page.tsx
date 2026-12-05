import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/Prose";
import { CONTACT_EMAIL, ISSUES_URL, PRIVACY_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact and support",
  description: "How to get help with Convero, report a problem or ask a question.",
  alternates: { canonical: "/contact" },
};

export default function Contact() {
  return (
    <ProsePage title="Contact and support" subtitle="How to get help or get in touch.">
      <h2>Check the help page first</h2>
      <p>
        Most problems, such as a file marked &ldquo;Not supported&rdquo;, a failed conversion or a result that is bigger than expected, are answered on the{" "}
        <Link href="/help">help page</Link>.
      </p>

      <h2>Get in touch</h2>
      {CONTACT_EMAIL ? (
        <p>
          Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> for support, privacy questions, policy questions or anything else.
        </p>
      ) : null}
      <p>
        {CONTACT_EMAIL ? "You can also report bugs and suggest tools" : "Report bugs, suggest tools and ask questions"} on the{" "}
        <a href={ISSUES_URL} rel="noopener">
          Convero issue tracker on GitHub
        </a>
        . Issues there are public, so do not include private information or attach files you would not want others to see.
      </p>

      <h2>Reporting a problem with a conversion</h2>
      <p>These details help us reproduce it:</p>
      <ul>
        <li>The tool you used, for example PNG to JPG.</li>
        <li>Your browser and device, for example Chrome on Windows or Safari on iPhone.</li>
        <li>The file type and roughly how large the file was.</li>
        <li>The message Convero showed, if any.</li>
      </ul>
      <p>
        Please do not send the file itself unless you are happy for it to be seen. Convero never receives your files when you use the tools, and we cannot see
        or recover them.
      </p>

      <h2>Privacy and legal questions</h2>
      <p>
        For questions about the <Link href="/privacy">privacy policy</Link>, <Link href="/cookies">cookie policy</Link> or{" "}
        <Link href="/terms">terms of service</Link>, or to report a security problem,{" "}
        {PRIVACY_EMAIL ? (
          <>
            email <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>.
          </>
        ) : (
          "use the issue tracker above, without including private details."
        )}
      </p>
    </ProsePage>
  );
}
