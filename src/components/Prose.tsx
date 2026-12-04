import { Hero } from "./Hero";
import { Footer } from "./Footer";

export function ProsePage({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <>
      <Hero title={title} subtitle={subtitle} />
      <main id="main" className="mx-auto w-full max-w-[1200px] px-4 pb-20 md:px-8">
        <article className="max-w-[72ch] rounded-panel border border-line bg-surface p-6 shadow-card sm:p-10 [&_h2]:mt-8 [&_h2]:text-[22px] [&_h2]:font-medium [&_h2]:leading-[1.3] [&_h2:first-child]:mt-0 [&_li]:mt-2 [&_p]:mt-3 [&_p]:text-[16px] [&_p]:leading-[26px] [&_p]:text-fg-2 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-fg-2 [&_a]:underline">
          {children}
        </article>
      </main>
      <Footer />
    </>
  );
}
