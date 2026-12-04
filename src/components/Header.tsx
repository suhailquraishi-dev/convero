"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Menu, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { useCommandPalette } from "./CommandPalette";

const NAV = [
  { href: "/tools", label: "All tools" },
  { href: "/tools/image", label: "Image" },
  { href: "/tools/pdf", label: "PDF" },
  { href: "/tools/audio", label: "Audio" },
  { href: "/tools/developer", label: "Developer" },
  { href: "/privacy", label: "Privacy" },
];

export function Header() {
  const pathname = usePathname();
  const { open } = useCommandPalette();
  const [menu, setMenu] = useState(false);
  const isMac = useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    () => true,
  );

  return (
    <header className="dark-surface relative z-20">
      <div className="mx-auto flex h-[72px] max-w-[1200px] items-center gap-6 px-4 md:px-8">
        <Logo />
        <nav aria-label="Main" className="ml-auto hidden items-center gap-1 lg:flex">
          {NAV.map((n) => {
            const active = pathname === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-2 text-[14px] transition-colors duration-150",
                  active ? "bg-white/10 text-on-dark" : "text-on-dark-2 hover:text-on-dark",
                )}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={open}
          className="ml-auto flex h-10 items-center gap-2 rounded-full border border-line-dark bg-white/5 pl-3 pr-2 text-[14px] text-on-dark-2 transition-colors hover:bg-white/10 hover:text-on-dark lg:ml-2"
          aria-label="Search tools"
        >
          <Search size={16} aria-hidden="true" />
          <span className="hidden sm:inline">Search tools</span>
          <kbd className="hidden rounded-md border border-line-dark px-1.5 text-[12px] sm:inline">{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <button
          type="button"
          className="grid size-10 place-items-center rounded-full text-on-dark lg:hidden"
          aria-expanded={menu}
          aria-controls="mobile-nav"
          aria-label={menu ? "Close menu" : "Open menu"}
          onClick={() => setMenu((m) => !m)}
        >
          {menu ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {menu && (
        <nav id="mobile-nav" aria-label="Main" className="mx-4 mb-4 rounded-card border border-line-dark bg-ink-2 p-2 lg:hidden animate-fade-in">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={pathname === n.href ? "page" : undefined}
              onClick={() => setMenu(false)}
              className={cn("block rounded-[10px] px-3 py-3 text-[15px]", pathname === n.href ? "bg-white/10 text-on-dark" : "text-on-dark-2")}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
