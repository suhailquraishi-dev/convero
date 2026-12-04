import { PageIntro, PageShell } from "./Hero";

export function ProsePage({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <PageShell>
      <PageIntro title={title} description={subtitle} />
      <div className="container-page pb-20">
        <article className="max-w-[72ch] border-t border-line pt-8 [&_a]:font-semibold [&_a]:text-fg [&_a]:underline [&_h2]:mt-10 [&_h2]:text-h2-sm [&_h2]:text-fg [&_h2:first-child]:mt-0 [&_li]:mt-2 [&_p]:mt-3 [&_p]:text-body [&_p]:text-fg-2 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-fg-2">
          {children}
        </article>
      </div>
    </PageShell>
  );
}
