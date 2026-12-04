import Link from "next/link";
import { forwardRef } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "lg" | "md" | "sm" | "icon" | "icon-sm";

const base =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-btn font-semibold transition-[background-color,border-color,color,box-shadow] duration-[120ms] disabled:cursor-not-allowed [&_svg]:shrink-0";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-hover active:bg-brand-active disabled:bg-sunken disabled:text-disabled",
  secondary: "border border-line-strong bg-surface text-fg shadow-press hover:border-fg/30 hover:bg-sunken active:bg-pressed disabled:border-line disabled:bg-surface disabled:text-disabled disabled:shadow-none",
  ghost: "text-fg-2 hover:bg-sunken hover:text-fg active:bg-pressed disabled:text-disabled disabled:hover:bg-transparent",
  danger: "text-danger hover:bg-danger-soft active:bg-danger-soft disabled:text-disabled",
};

const sizes: Record<ButtonSize, string> = {
  lg: "h-12 px-5 text-btn",
  md: "h-10 px-4 text-sm",
  sm: "h-8 px-3 text-meta",
  icon: "size-11 [&_svg]:size-5",
  "icon-sm": "size-9 [&_svg]:size-[18px]",
};

export function buttonClass({ variant = "secondary", size = "md", className }: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize; loading?: boolean };

export const Button = forwardRef<HTMLButtonElement, Props>(function Button({ variant, size, loading, className, children, disabled, type = "button", ...rest }, ref) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClass({ variant, size, className })} {...rest}>
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
});

export function ButtonLink({ href, variant, size, className, children, ...rest }: React.ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <Link href={href} className={buttonClass({ variant, size, className })} {...rest}>
      {children}
    </Link>
  );
}

/** Shared input styling: 44 px high, 8 px radius. */
export const inputClass =
  "h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-body text-fg transition-colors duration-[120ms] placeholder:text-fg-3 hover:border-fg/30 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20 disabled:bg-sunken disabled:text-disabled";
