import { ANALYTICS_EVENTS, ANALYTICS_PROVIDER } from "@/lib/analytics";
import { GOOGLE_ADS_ON } from "@/lib/google-ads";
import { MONITORING_DSN } from "@/lib/monitoring";
import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/Prose";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Convero handles your files and data: files are processed in your browser and never uploaded.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <ProsePage title="Privacy policy" subtitle="Plain answers about what happens to your files and data. Last updated 6 December 2026.">
      <h2>Your files stay on your device</h2>
      <p>
        Every tool you can use on Convero runs inside your web browser. The file is read, converted and saved by code running on your own computer or phone.
        File contents and file names are not sent to Convero or to anyone else, so Convero does not receive, store, keep or delete your files. There is no
        retention period because there is nothing to retain.
      </p>
      <p>
        You can check this yourself: open your browser&apos;s developer tools, go to the Network tab and run a conversion. No request carries your file.{" "}
        <Link href="/security">File processing and security</Link> explains how.
      </p>

      <h2>What the browser keeps</h2>
      <ul>
        <li>Converted results live in the tab&apos;s memory until you remove them, clear the list or close the tab.</li>
        <li>
          When you send files or a result on to another tool, they wait in your browser&apos;s storage (IndexedDB) until that tool opens them, and are then
          deleted. Anything not picked up is deleted after two minutes. They never leave your device.
        </li>
        <li>
          Your recently used and favourite tools are stored in your browser&apos;s local storage as a list of tool names, so the search menu can show them first.
          Nothing else is stored there, and it never leaves your device. Clearing site data removes it.
        </li>
      </ul>

      {ANALYTICS_PROVIDER ? (
        <>
          <h2>No accounts; privacy-friendly usage statistics</h2>
          <p>
            Convero has no accounts, sign-up or newsletter, and does not ask for your name or email to use the tools. To learn which tools are used and where
            they fail, Convero counts a small set of events with {ANALYTICS_PROVIDER}: {ANALYTICS_EVENTS.map((e) => e.replace(/_/g, " ")).join(", ")}.
          </p>
          <p>
            Each event carries at most the tool name, the file format, the number of files, a coarse size range (for example 1 to 10 MB) and, for searches,
            the length of the query and the position of the result picked. File contents, file names, folder paths, document metadata, the words you search
            for and anything you type are never sent. A download is counted when it starts; browsers do not report whether the file was saved.
          </p>
          <p>
            Pages viewed are counted too: the page address without anything after the question mark, the site that linked to Convero (its address only),
            campaign tags such as utm_source, and the screen size. {ANALYTICS_PROVIDER} sets no cookies and stores nothing on your device. Like any website, it
            sees your IP address and browser when the count is made; it uses them to tell visits and countries apart and does not keep the IP address or build
            a profile of you. No {ANALYTICS_PROVIDER} script runs on Convero: each count is one small request made by Convero&apos;s own code.
          </p>
          <p>
            To see which channels bring useful visits, the first page of a visit is labelled with a channel (such as search engine, AI assistant, social
            site, ad or direct) worked out from the linking site and campaign tags. Four steps are then counted once per visit: arriving, adding a file,
            completing a conversion and starting a download. The label is kept in the tab&apos;s memory only, is not stored and is not linked to you. Counting
            happens only on convero.online itself, not on test versions of the site.
          </p>
        </>
      ) : (
        <>
          <h2>No accounts and no analytics</h2>
          <p>
            Convero has no accounts, sign-up or newsletter, and does not ask for your name or email to use the tools. It does not currently run analytics. If
            analytics are ever added, this page will be updated first, and they will never include file contents, file names or file metadata.
          </p>
        </>
      )}

      {GOOGLE_ADS_ON && (
        <>
          <h2>Measuring Convero&apos;s own ads</h2>
          <p>
            When Convero advertises on Google Search, a Google tag on Convero&apos;s pages (not in the converter, which runs separately) tells Google Ads when a
            visit that came from an ad completes a conversion and starts a download, so Convero can see which ads work. It sends that this happened, the page
            address and Google&apos;s ad click details. It never sends files, file names, formats or what you converted. Google may set cookies such as _gcl_au
            for this. In the European Economic Area, the United Kingdom and Switzerland this happens only if you agree in the consent message; without consent
            Google receives a reduced signal with no cookies. Convero does not use this tag for remarketing or ad personalisation.
          </p>
        </>
      )}

      {MONITORING_DSN ? (
        <>
          <h2>Error reports</h2>
          <p>
            When something breaks, such as a tool that fails to load or a conversion that stops with an unexpected error, Convero sends a short error report to
            Sentry so the problem can be fixed. A report contains the kind of problem, the tool, the file format, a coarse size range, the name of the error
            type, the places in Convero&apos;s own code where it happened, the page address without anything after the question mark, the release and your
            browser&apos;s user agent. It never contains error message text, file contents, file names, document metadata, anything you type or a recording of
            the page. Sentry sets no cookies on Convero, Convero asks Sentry not to store IP addresses, and reports are deleted after Sentry&apos;s retention
            period (30 days on the current plan).
          </p>
        </>
      ) : null}

      <h2>Hosting</h2>
      <p>
        The website is served by a hosting provider. Like any web server, it receives standard request information when your browser loads a page, such as your
        IP address, the page requested and your browser&apos;s user agent, and may keep it in short-lived logs for security and reliability. These requests are
        for the pages and code only, never for your files.
      </p>

      <h2>Advertising</h2>
      <p>
        Convero may show ads from Google AdSense to keep the tools free. When ads are shown, Google&apos;s ad code runs on those pages and Google and its
        partners may use cookies or similar technology to show ads, including ads based on your previous visits to this and other sites, and to measure them.
        See <a href="https://policies.google.com/technologies/partner-sites">how Google uses information from sites that use its services</a> and{" "}
        <a href="https://policies.google.com/technologies/ads">how Google uses cookies in advertising</a>.
      </p>
      <ul>
        <li>
          You can turn off personalised ads in <a href="https://adssettings.google.com">Google&apos;s Ad Settings</a>, or opt out of some third-party vendors at{" "}
          <a href="https://www.aboutads.info/choices/">aboutads.info</a>.
        </li>
        <li>In the European Economic Area, the UK and Switzerland, you are asked for consent through Google&apos;s consent message before personalised ads are used.</li>
        <li>
          In US states with privacy laws that give this right, Google shows a &quot;Do Not Sell or Share My Personal Information&quot; link on pages with ads.
          Use it to opt out of the sale or sharing of your personal information for personalised ads.
        </li>
        <li>Convero does not share your files with ad code. Conversion happens in your browser, and file contents and names are not sent anywhere, including to Google.</li>
      </ul>
      <p>
        The <Link href="/cookies">cookie policy</Link> lists what is stored in your browser.
      </p>

      <h2>Children</h2>
      <p>Convero is a general-purpose tool and is not directed at children under 13.</p>

      <h2>Future server processing</h2>
      <p>
        Some formats, such as video and office documents, may need server processing in the future. Those tools are listed as coming later and cannot be used
        today. Before any of them is switched on, this page will explain what is uploaded, where it is stored and when it is deleted, and the tool itself will
        say clearly that it uploads files.
      </p>

      <h2>Changes and contact</h2>
      <p>
        If this policy changes, the date at the top of this page will change too. Questions about privacy can be sent through the{" "}
        <Link href="/contact">contact page</Link>.
      </p>
    </ProsePage>
  );
}
