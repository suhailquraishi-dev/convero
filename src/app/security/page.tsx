import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/Prose";
import { APP_ORIGIN } from "@/lib/embed";

const APP_HOST = APP_ORIGIN ? new URL(APP_ORIGIN).host : null;

export const metadata: Metadata = {
  title: "File processing and security",
  description: "How Convero processes files in your browser, what that protects, its limits, and how to verify it yourself.",
  alternates: { canonical: "/security" },
};

export default function Security() {
  return (
    <ProsePage title="File processing and security" subtitle="Where your files go (nowhere), and how to check.">
      <h2>All processing happens in your browser</h2>
      <p>
        Convero has no server that processes files. When you add a file, your browser reads it from your device and the tool converts it using code that was
        downloaded with the page: image tools draw and re-encode the picture in the browser, PDF tools rebuild or render the document in the browser, audio
        tools decode the sound with your browser&apos;s own audio support, and data and ZIP tools work on the file in memory. The result is created on your device
        and saved with your browser&apos;s normal download.
      </p>
      <h2>What this means</h2>
      <ul>
        <li>Your files and file names are never uploaded, so they are never stored, kept or deleted on a server. There is no server copy to leak.</li>
        <li>
          Results stay in the tab&apos;s memory until you remove them or close the tab. When you send a result or your files to another tool, they wait in
          your browser&apos;s storage until that tool opens them, then are deleted; anything not picked up is deleted after two minutes.
        </li>
        <li>Once the page has loaded, conversions keep working if you go offline.</li>
      </ul>
      <h2>Limits you should know about</h2>
      <ul>
        <li>
          In-browser processing protects your files from the network, not from your own device. Anyone or anything with access to your device, such as browser
          extensions with permission to read pages, can still see what you open.
        </li>
        <li>Downloaded results are ordinary files on your device. Delete them if you do not want to keep them.</li>
        <li>Large files are limited by your device&apos;s memory. Each tool page lists its size limit and other limitations.</li>
        <li>
          {APP_HOST ? (
            <>
              The converter runs from its own address, {APP_HOST}, shown inside each tool page. Ads and usage statistics load only on the page around it. Your
              browser keeps the two apart, so their code cannot read your files, file names or results, and the converter is only allowed to contact its own
              address. See the <Link href="/privacy">privacy policy</Link>.
            </>
          ) : (
            <>
              The pages themselves are loaded from Convero&apos;s host and, when ads are shown, ad code is loaded from Google. That code runs in the same page,
              but Convero never passes your files or file names to it. See the <Link href="/privacy">privacy policy</Link>.
            </>
          )}
        </li>
      </ul>
      <h2>How to verify it yourself</h2>
      <p>You do not have to take our word for it. In Chrome, Edge or Firefox on a computer:</p>
      <ul>
        <li>Open a tool, then open developer tools (F12, or Ctrl+Shift+I, or Cmd+Option+I on a Mac) and choose the Network tab.</li>
        <li>Clear the list, add a file and run the conversion.</li>
        <li>Look at the requests that appear. None of them carries your file: there is no upload with a size like your file&apos;s.</li>
        <li>For a stronger test, load the tool, switch the Network tab to Offline (or turn off Wi-Fi), then convert. It still works.</li>
      </ul>
      <p>In Safari, turn on the Develop menu in Settings, Advanced, then use Develop, Show Web Inspector, Network.</p>
      <h2>Reporting a security issue</h2>
      <p>
        If you find a security problem, please report it through the <Link href="/contact">contact page</Link>. Do not include private files or details in a
        public report.
      </p>
    </ProsePage>
  );
}
