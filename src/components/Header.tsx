"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { CATEGORIES } from "@/lib/formats";
import { AVAILABLE_TOOLS, POPULAR, toolsForCategory } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { useCommandPalette } from "./CommandPalette";
import { FileIcon, CATEGORY_FORMAT } from "./FileIcon";

const LINKS = [
  { href: "/tools/image", label: "Image" },
  { href: "/tools/pdf", label: "PDF" },
  { href: "/tools/audio", label: "Audio" },
  { href: "/tools/developer", label: "Developer" },
];

const LIVE_CATEGORIES = CATEGORIES.filter((c) => toolsForCategory(c.id).some((t) => t.status === "available"));

export function Header() {
  const pathname = usePathname();
  const { open } = useCommandPalette();
  const [mobile, setMobile] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isMac = useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    () => true,
  );

  // Close the tools menu on outside click or Escape.
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const toolsActive = pathname === "/tools";
  const linkClass = (active: boolean) =>
    cn(
      "relative inline-flex h-16 items-center px-3 text-sm font-semibold transition-colors duration-[120ms]",
      active ? "text-fg after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand" : "text-fg-2 hover:text-fg",
    );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="container-page flex h-16 items-center gap-2">
        <Logo className="mr-4" />

        <nav aria-label="Main" className="hidden items-center lg:flex">
          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-expanded={menu}
              aria-controls="tools-menu"
              onClick={() => setMenu((m) => !m)}
              className={cn(linkClass(toolsActive || menu), "gap-1")}
            >
              Tools <ChevronDown size={16} className={cn("transition-transform duration-150", menu && "rotate-180")} aria-hidden="true" />
            </button>
            {menu && (
              <div id="tools-menu" className="absolute left-0 top-[calc(100%+1px)] w-[760px] rounded-b-xl rounded-t-none border border-line bg-surface p-2 shadow-pop animate-pop-in">
                <div className="grid grid-cols-3 gap-1">
                  {LIVE_CATEGORIES.map((c) => {
                    const count = toolsForCategory(c.id).filter((t) => t.status === "available").length;
                    return (
                      <Link
                        key={c.id}
                        href={`/tools/${c.id}`}
                        onClick={() => setMenu(false)}
                        className="flex items-start gap-3 rounded-lg p-3 transition-colors duration-[120ms] hover:bg-sunken"
                      >
                        <FileIcon format={CATEGORY_FORMAT[c.id]} size={32} />
                        <span>
                          <span className="block text-sm font-semibold text-fg">
                            {c.label} <span className="tabular font-normal text-fg-3">{count}</span>
                          </span>
                          <span className="mt-0.5 block text-meta text-fg-2">{c.blurb}</span>
                        </span>
                      </Link>
                    );
                  })}
                  <Link href="/tools" onClick={() => setMenu(false)} className="flex items-center gap-3 rounded-lg p-3 text-sm font-semibold text-fg transition-colors hover:bg-sunken">
                    All {AVAILABLE_TOOLS.length} tools →
                  </Link>
                </div>
                <div className="mt-1 border-t border-line px-3 pb-1 pt-3">
                  <p className="text-meta text-fg-3">Popular</p>
                  <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                    {POPULAR.slice(0, 8).map((slug) => {
                      const t = AVAILABLE_TOOLS.find((x) => x.slug === slug)!;
                      return (
                        <li key={slug}>
                          <Link href={`/${slug}`} onClick={() => setMenu(false)} className="text-sm text-fg-2 hover:text-fg hover:underline">
                            {t.title}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            )}
          </div>
          {LINKS.map((n) => (
            <Link key={n.href} href={n.href} aria-current={pathname === n.href ? "page" : undefined} className={linkClass(pathname === n.href)}>
              {n.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          onClick={open}
          className="ml-auto flex h-10 items-center gap-2 rounded-btn border border-line-strong bg-surface px-3 text-sm text-fg-3 transition-colors duration-[120ms] hover:border-fg/30 hover:text-fg-2 sm:w-64"
          aria-label="Search tools"
        >
          <Search size={16} aria-hidden="true" />
          <span className="hidden sm:inline">Search tools</span>
          <kbd className="ml-auto hidden rounded-sm border border-line px-1.5 font-sans text-meta text-fg-3 sm:inline">{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <button
          type="button"
          className="grid size-11 place-items-center rounded-btn text-fg hover:bg-sunken lg:hidden"
          aria-expanded={mobile}
          aria-controls="mobile-nav"
          aria-label={mobile ? "Close menu" : "Open menu"}
          onClick={() => setMobile((m) => !m)}
        >
          {mobile ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobile && (
        <nav id="mobile-nav" aria-label="Main" className="max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-line bg-surface lg:hidden animate-fade-in">
          <ul className="container-page py-2">
            <li>
              <Link href="/tools" onClick={() => setMobile(false)} aria-current={toolsActive ? "page" : undefined} className="flex h-12 items-center text-body font-semibold">
                All tools
              </Link>
            </li>
            {LIVE_CATEGORIES.map((c) => (
              <li key={c.id} className="border-t border-line">
                <Link href={`/tools/${c.id}`} onClick={() => setMobile(false)} aria-current={pathname === `/tools/${c.id}` ? "page" : undefined} className="flex h-14 items-center gap-3">
                  <FileIcon format={CATEGORY_FORMAT[c.id]} size={28} />
                  <span className={cn("text-body font-semibold", pathname === `/tools/${c.id}` && "text-brand")}>{c.label}</span>
                  <span className="tabular ml-auto text-sm text-fg-3">{toolsForCategory(c.id).filter((t) => t.status === "available").length}</span>
                </Link>
              </li>
            ))}
            <li className="border-t border-line">
              <Link href="/help" onClick={() => setMobile(false)} className="flex h-12 items-center text-body text-fg-2">
                Help
              </Link>
            </li>
            <li>
              <Link href="/privacy" onClick={() => setMobile(false)} className="flex h-12 items-center text-body text-fg-2">
                Privacy
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
