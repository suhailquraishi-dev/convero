import Link from "next/link";
import { LIVE_CATEGORIES, POPULAR, getTool } from "@/lib/registry";
import { LEGAL_PAGES } from "@/lib/site";
import { adsenseScriptLoading } from "@/lib/ads";
import { ConsentLink } from "./ConsentLink";
import { RELEASE } from "@/lib/build";
import { Logo } from "./Logo";

export function Footer() {
  const popular = POPULAR.slice(0, 6).map((s) => getTool(s)!);
  const categories = LIVE_CATEGORIES;
  return (
    <footer className="dark-surface mt-auto bg-ink text-on-dark-2">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo surface="dark" />
          <p className="mt-4 max-w-xs text-sm">Convert, compress and edit files in your browser.</p>
        </div>
        <FooterCol title="Tools" links={[{ href: "/tools", label: "All tools" }, { href: "/convert", label: "Universal converter" }, ...categories.map((c) => ({ href: `/tools/${c.id}`, label: c.label }))]} />
        <FooterCol title="Popular" links={popular.map((t) => ({ href: `/${t.slug}`, label: t.title }))} />
        <FooterCol
          title="Convero"
          links={[
            { href: "/guides", label: "Guides" },
            { href: "/help", label: "Help" },
            ...LEGAL_PAGES.filter((p) => p.href === "/about" || p.href === "/contact"),
          ]}
        />
        <FooterCol title="Policies" links={LEGAL_PAGES.filter((p) => p.href !== "/about" && p.href !== "/contact")} />
      </div>
      <div className="border-t border-line-dark">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-6 text-meta">
          <p>
            © {new Date().getFullYear()} Convero{" "}
            <span className="tabular" title="Release version and build">
              {`v${RELEASE.version} (${RELEASE.commit})`}
            </span>
          </p>
          {adsenseScriptLoading() && (
            <ConsentLink className="rounded-sm underline-offset-2 transition-colors duration-[120ms] hover:text-on-dark hover:underline" />
          )}
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: readonly { href: string; label: string }[] }) {
  return (
    <nav aria-label={`Footer: ${title}`}>
      <h2 className="text-sm font-semibold text-on-dark">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="rounded-sm transition-colors duration-[120ms] hover:text-on-dark">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
