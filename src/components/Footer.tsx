import Link from "next/link";
import { CATEGORIES } from "@/lib/formats";
import { POPULAR, getTool } from "@/lib/registry";
import { Logo } from "./Logo";

export function Footer() {
  const popular = POPULAR.map(getTool).filter(Boolean).slice(0, 6);
  return (
    <footer className="dark-surface mt-auto bg-ink text-on-dark-2">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-[14px] leading-[22px]">
            File conversion that runs in your browser. Supported tools never upload your files.
          </p>
        </div>
        <FooterCol title="Categories" links={CATEGORIES.filter((c) => ["image", "pdf", "audio", "developer", "archive"].includes(c.id)).map((c) => ({ href: `/tools/${c.id}`, label: c.label }))} />
        <FooterCol title="Popular" links={popular.map((t) => ({ href: `/${t!.slug}`, label: t!.title }))} />
        <FooterCol
          title="Convero"
          links={[
            { href: "/tools", label: "All tools" },
            { href: "/help", label: "Help" },
            { href: "/privacy", label: "Privacy" },
            { href: "/terms", label: "Terms" },
          ]}
        />
      </div>
      <div className="border-t border-line-dark">
        <p className="mx-auto max-w-[1200px] px-4 py-6 text-[13px] md:px-8">© {new Date().getFullYear()} Convero</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="text-[13px] font-medium uppercase tracking-wider text-on-dark">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-[14px]">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="transition-colors hover:text-on-dark">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
