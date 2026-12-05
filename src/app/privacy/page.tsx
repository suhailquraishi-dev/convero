import type { Metadata } from "next";
import { ProsePage } from "@/components/Prose";

export const metadata: Metadata = { title: "Privacy", description: "How Convero handles your files and data.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <ProsePage title="Privacy" subtitle="Plain answers about what happens to your files.">
      <h2>Your files stay on your device</h2>
      <p>
        Every tool marked as ready on Convero runs inside your web browser. The file is read, converted and saved by code running on your own
        computer or phone. File contents and file names are not sent to Convero or to anyone else.
      </p>
      <p>
        You can check this yourself: open your browser&apos;s developer tools, go to the Network tab and run a conversion. No request carries your file.
        Converting also keeps working if you go offline after the page has loaded.
      </p>
      <h2>What the browser keeps</h2>
      <ul>
        <li>Converted results live in memory until you remove them, clear the list or close the tab.</li>
        <li>Your recently used and favourite tools are stored in your browser&apos;s local storage so the search menu can show them first. Clearing site data removes them.</li>
      </ul>
      <h2>Server processing</h2>
      <p>
        Some formats, such as video and office documents, will need server processing in the future. Those tools are marked Soon and cannot be used today.
        Before any of them is switched on, this page will explain what is uploaded, where it is stored, and when it is deleted, and the tool itself will say
        clearly that it uploads files.
      </p>
      <h2>Advertising</h2>
      <p>
        Convero shows ads from Google AdSense to keep the tools free. Google&apos;s ad code runs on these pages and may use cookies or similar technology
        to show and measure ads, as described in{" "}
        <a href="https://policies.google.com/technologies/partner-sites">how Google uses information from sites that use its services</a>. Convero
        does not share your files with the ad code: conversion happens in your browser, and file contents and names are not sent anywhere, including to Google.
      </p>
      <h2>Analytics</h2>
      <p>Convero does not currently run analytics. If usage analytics are added, they will never include file contents, file names or file metadata.</p>
    </ProsePage>
  );
}
