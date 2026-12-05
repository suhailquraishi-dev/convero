import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/Prose";

export const metadata: Metadata = { title: "Help", description: "Answers to common Convero questions and fixes for common problems.", alternates: { canonical: "/help" } };

export default function Help() {
  return (
    <ProsePage title="Help" subtitle="Fixes for the most common problems.">
      <h2>A file says &ldquo;Not supported&rdquo;</h2>
      <p>
        Convero reads the real file type from the file&apos;s contents. If no ready tool accepts that type, the file is marked Not supported. You can still bundle it
        into a ZIP. See <Link href="/tools">all tools</Link> for what is ready and what is coming soon.
      </p>
      <h2>A conversion failed</h2>
      <ul>
        <li>The file may be damaged. Try opening it in another app first.</li>
        <li>PDFs with a password need the password removed before they can be edited.</li>
        <li>Very large images or long audio can run out of memory, especially on phones. Try a smaller file, or close other tabs.</li>
        <li>Some formats, such as AVIF or audio inside video files, depend on what your browser can decode. A recent Chrome, Edge, Firefox or Safari works best.</li>
      </ul>
      <p>Press the retry button on the file to run it again. Other files in the list are not affected.</p>
      <h2>The result is bigger than the original</h2>
      <p>
        Lossless formats like PNG and WAV keep every detail of what they are given, which can make them larger than compressed originals like JPG or MP3. Converting a JPG or MP3 to a lossless format does not bring back detail that was already lost; it only stops further loss. Convero shows the real sizes so
        you can choose a different output, or use <Link href="/compress-image">Compress image</Link>.
      </p>
      <h2>Keyboard shortcuts</h2>
      <ul>
        <li>Ctrl+K or ⌘K opens tool search from any page.</li>
        <li>Ctrl+V or ⌘V pastes copied images or files into the converter.</li>
        <li>Escape closes dialogs and search.</li>
      </ul>
    </ProsePage>
  );
}
