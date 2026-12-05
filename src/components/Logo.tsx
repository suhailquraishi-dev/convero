import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Convero lockup: the official symbol (geometry from public/brand, unchanged)
 * beside the wordmark set in Manrope 700, the same face and weight as the hero
 * headline. 26 px high, about 126 px wide, above the kit's 120 px minimum.
 * "light" surfaces get ink text, "dark" surfaces white; the symbol stays red.
 */
export function Logo({ surface = "light", className }: { surface?: "light" | "dark"; className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex h-[26px] shrink-0 items-center gap-[7px] rounded-sm", className)} aria-label="Convero home">
      <svg viewBox="0 0 156 144" width={28} height={26} aria-hidden="true" className="shrink-0">
        <path fill="#E60023" d="M89.1416 0C98.7735 0 108.011 3.82619 114.822 10.6369C121.632 17.4477 125.459 26.6851 125.459 36.3169V38.518C124.358 73.0741 98.3859 91.3426 63.8298 91.3426V79.8973L37.4175 102.788L63.8298 126.559V113.353C107.19 113.353 134.483 83.1988 135.363 45.3412L135.412 42.232C140.178 43.1234 144.604 45.4337 148.081 48.9107C152.622 53.4512 155.172 59.6096 155.172 66.0308V119.956C155.172 126.085 152.738 131.964 148.403 136.298C144.069 140.632 138.191 143.067 132.062 143.067H49.9633C43.4253 143.067 37.1551 140.47 32.532 135.847C28.6474 131.962 26.1934 126.914 25.5085 121.522L25.752 116.654C29.7139 78.1365 58.3272 58.7674 89.1416 58.7674V72.6339L117.315 46.8819L89.1416 21.5701V36.7572C48.6377 36.7572 17.2809 65.7224 14.3512 107.189C11.0969 106.316 8.09679 104.601 5.67302 102.177C2.04062 98.5449 0 93.6183 0 88.4813V23.1108C0 16.9814 2.43491 11.1031 6.76902 6.76902C11.1031 2.43491 16.9814 0 23.1108 0H89.1416Z" />
      </svg>
      <span
        aria-hidden="true"
        className={cn("font-sans text-[27px] font-bold leading-none tracking-[-0.04em]", surface === "dark" ? "text-white" : "text-ink")}
        style={{ marginTop: -3 }}
      >
        convero
      </span>
    </Link>
  );
}
