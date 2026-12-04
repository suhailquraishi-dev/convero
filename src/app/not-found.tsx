import Link from "next/link";
import { Hero } from "@/components/Hero";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Hero title="Page not found" subtitle="This page doesn't exist, or the tool isn't available yet." />
      <main id="main" className="mx-auto w-full max-w-[1200px] px-4 pb-20 md:px-8">
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="inline-flex h-12 items-center rounded-full bg-fg px-6 text-[15px] font-medium text-white hover:bg-ink-3">
            Go to the converter
          </Link>
          <Link href="/tools" className="inline-flex h-12 items-center rounded-full border border-line bg-surface px-6 text-[15px] font-medium hover:bg-sunken">
            Browse all tools
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
