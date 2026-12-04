import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Header } from "./Header";
import { Footer } from "./Footer";

/** Page shell: header, a <main> landmark holding everything, footer. */
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}

/** Page title block. Left aligned, compact; the display size is reserved for the homepage. */
export function PageIntro({
  title,
  description,
  crumbs,
  display = false,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  crumbs?: { href: string; label: string }[];
  display?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="container-page pb-6 pt-8 md:pb-8 md:pt-12">
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-3">
          <ol className="flex flex-wrap items-center gap-1 text-meta text-fg-3">
            {crumbs.map((c, i) => (
              <li key={c.href} className="flex items-center gap-1">
                {i > 0 && <ChevronRight size={14} aria-hidden="true" />}
                <Link href={c.href} className="rounded-sm hover:text-fg hover:underline">
                  {c.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <h1 className={display ? "max-w-[18ch] text-display-sm text-fg md:text-display" : "text-h1-sm text-fg md:text-h1"}>{title}</h1>
      {description && <p className="mt-3 max-w-[60ch] text-body text-fg-2 md:text-[1.0625rem] md:leading-7">{description}</p>}
      {children}
    </div>
  );
}
