import type { Metadata } from "next";
import { Hero } from "@/components/Hero";
import { Footer } from "@/components/Footer";
import { Workspace } from "@/components/workspace/Workspace";

export const metadata: Metadata = {
  title: "Universal converter",
  description: "Drop any supported file and choose an output for each one. Runs in your browser.",
  alternates: { canonical: "/convert" },
};

export default function ConvertPage() {
  return (
    <>
      <Hero title="Universal converter" subtitle="Drop files of any supported type. Each one gets its own output and options.">
        <Workspace />
      </Hero>
      <main id="main" className="flex-1" />
      <Footer />
    </>
  );
}
