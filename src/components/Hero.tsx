import Link from "next/link";
import { Header } from "./Header";

/** Dark aurora band with the header; children (usually the workspace) overlap its lower edge. */
export function Hero({
  eyebrow,
  title,
  subtitle,
  links,
  children,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  links?: { href: string; label: string }[];
  children?: React.ReactNode;
}) {
  return (
    <div className="dark-surface relative isolate bg-ink">
      <div className="aurora -z-10" aria-hidden="true" />
      <Header />
      <div className="mx-auto max-w-[1200px] px-4 pb-10 pt-8 md:px-8 md:pt-14">
        {eyebrow}
        <h1 className="mt-5 max-w-[760px] text-[34px] font-medium leading-[1.1] tracking-[-0.03em] text-on-dark sm:text-[44px] md:text-[56px]">{title}</h1>
        {subtitle && <p className="mt-4 max-w-[620px] text-[16px] leading-6 text-on-dark-2 md:text-[17px] md:leading-7">{subtitle}</p>}
        {links && links.length > 0 && (
          <nav aria-label="Popular tools" className="mt-6 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[13px] text-on-dark-2">Popular:</span>
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-full border border-line-dark bg-white/5 px-3 py-1.5 text-[13px] text-on-dark transition-colors hover:bg-white/15">
                {l.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
      {children && <div className="relative z-10 mx-auto max-w-[1000px] px-4 pb-0 md:px-8">{children}</div>}
      <div className="h-16 bg-gradient-to-b from-transparent to-canvas md:h-24" aria-hidden="true" />
    </div>
  );
}

export function Eyebrow({ children, tag }: { children: React.ReactNode; tag?: string }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-line-dark bg-white/5 py-1 pl-1 pr-3 text-[13px] text-on-dark">
      {tag && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[12px] font-medium text-fg">
          <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
          {tag}
        </span>
      )}
      {children}
    </p>
  );
}
