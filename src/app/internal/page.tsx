import type { Metadata } from "next";
import { ProsePage } from "@/components/Prose";
import { InternalToggle } from "@/components/InternalToggle";

export const metadata: Metadata = {
  title: "Internal traffic",
  description: "Exclude this browser from Convero's usage statistics and ad conversion measurement.",
  robots: { index: false, follow: false },
};

/** For the site owner and testers. Not linked from the site or listed in the sitemap. */
export default function InternalPage() {
  return (
    <ProsePage title="Internal traffic" subtitle="For Convero's owner and testers.">
      <p>
        Visits from a browser marked here are never counted: no pageviews, events, funnel steps or ad conversions. The mark is one entry in this
        browser&apos;s local storage on this site, so set it once on each browser and device you use. Clearing site data removes it.
      </p>
      <InternalToggle />
    </ProsePage>
  );
}
