import type { Metadata } from "next";
import Link from "next/link";
import { GOOGLE_ADS_ON } from "@/lib/google-ads";
import { ProsePage } from "@/components/Prose";

export const metadata: Metadata = {
  title: "Cookie policy",
  description: "What Convero stores in your browser: local storage for recent and favourite tools, and Google AdSense cookies when ads are shown.",
  alternates: { canonical: "/cookies" },
};

export default function Cookies() {
  return (
    <ProsePage title="Cookie policy" subtitle="What is stored in your browser, and why. Last updated 6 December 2026.">
      <h2>Convero&apos;s own storage</h2>
      <p>Convero does not set its own cookies. It uses your browser&apos;s local storage for two small lists:</p>
      <ul>
        <li>
          <strong>Recently used tools</strong>: the names of tools you opened recently, so the search menu can show them first.
        </li>
        <li>
          <strong>Favourite tools</strong>: the names of tools you marked with the star.
        </li>
      </ul>
      <p>
        These lists hold tool names only, never files, file names or personal details. They stay on your device and are not sent to Convero or anyone else.
        They are needed for features you choose to use, and you can remove them at any time by clearing this site&apos;s data in your browser settings.
      </p>
      <p>
        When you send files or a result on to another tool, they are kept in your browser&apos;s storage (IndexedDB) only until that tool opens them, and at
        most two minutes. They never leave your device.
      </p>
      <p>
        Convero&apos;s usage statistics and error reports, described in the <Link href="/privacy">privacy policy</Link>, set no cookies and store nothing in
        your browser. The only exception is a setting Convero&apos;s own team can turn on to exclude their browsers from the statistics.
      </p>

      <h2>Google AdSense cookies</h2>
      <p>
        When ads are shown, Google AdSense and its partners may set cookies or use similar technology (such as local storage or device identifiers) to show ads,
        limit how often you see the same ad, measure ad performance and prevent fraud. Where you have consented, they may also be used to personalise ads based
        on your visits to this and other websites. These cookies are set by Google, not by Convero, and are governed by Google&apos;s policies:
      </p>
      <ul>
        <li>
          <a href="https://policies.google.com/technologies/ads">How Google uses cookies in advertising</a>
        </li>
        <li>
          <a href="https://policies.google.com/technologies/partner-sites">How Google uses information from sites that use its services</a>
        </li>
        <li>
          <a href="https://policies.google.com/privacy">Google Privacy Policy</a>
        </li>
      </ul>

      {GOOGLE_ADS_ON && (
        <>
          <h2>Google Ads conversion cookies</h2>
          <p>
            When Convero advertises on Google, a Google tag on Convero&apos;s pages may set cookies such as _gcl_au to tell Google Ads which ad visits led to a
            completed conversion and download. In the European Economic Area, the UK and Switzerland these cookies are only set after you agree in
            Google&apos;s consent message. The tag is not used for remarketing, and it never runs in the converter.
          </p>
        </>
      )}

      <h2 id="choices">Your choices</h2>
      <ul>
        <li>
          In the European Economic Area, the UK and Switzerland, Google&apos;s consent message asks for your choice before cookies are used for personalised ads.
          You can change your choice later from the same message.
        </li>
        <li>
          In US states with privacy laws that give this right, Google shows a &quot;Do Not Sell or Share My Personal Information&quot; link on pages with ads.
          Use it to opt out of the sale or sharing of your personal information for personalised ads.
        </li>
        <li>
          Anywhere, you can turn off personalised ads in <a href="https://adssettings.google.com">Google&apos;s Ad Settings</a>.
        </li>
        <li>You can block or delete cookies and site data in your browser settings. The converter keeps working without them.</li>
      </ul>

      <h2>Questions</h2>
      <p>
        See the <Link href="/privacy">privacy policy</Link> for more, or get in touch through the <Link href="/contact">contact page</Link>.
      </p>
    </ProsePage>
  );
}
