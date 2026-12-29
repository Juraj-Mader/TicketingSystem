import Link from "next/link";
import type { Locale } from "@/lib/i18n";

// Wordmark with the notched mark (the same shape as the favicon)
export function Logo({ locale, tone = "dark", onClick }: { locale: Locale; tone?: "dark" | "light"; onClick?: () => void }) {
  const ink = tone === "dark" ? "text-forest" : "text-surface";
  const mark = tone === "dark" ? "bg-forest" : "bg-surface";
  return (
    <Link
      href={`/${locale}`}
      onClick={onClick}
      aria-label="Perfora"
      className={`group inline-flex shrink-0 items-center gap-2 font-display text-[1.02rem] font-extrabold tracking-[0.02em] ${ink}`}
    >
      <span
        aria-hidden
        className={`relative inline-block size-[1.15rem] rounded-[5px] ${mark} [mask:radial-gradient(circle_at_50%_0,transparent_4px,#000_4.5px)] transition-transform duration-500 ease-[var(--ease-print)] group-hover:rotate-[-8deg]`}
      >
        <span className="absolute bottom-[3px] right-[3px] size-[5px] rounded-full bg-stamp" />
      </span>
      PERFORA
    </Link>
  );
}
