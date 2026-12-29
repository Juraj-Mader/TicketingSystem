"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localeLabels, localeNames, locales, stripLocale } from "@/lib/i18n";
import { useI18n } from "@/components/providers/I18nProvider";

// SK / CZ / EN. Remembers the choice in the strictly necessary NEXT_LOCALE cookie (used for "/").
export function LanguageSwitcher({ tone = "dark", className = "" }: { tone?: "dark" | "light"; className?: string }) {
  const { locale, m } = useI18n();
  const pathname = usePathname() ?? `/${locale}`;
  const rest = stripLocale(pathname);
  const idle = tone === "dark" ? "text-muted hover:text-forest" : "text-sage/80 hover:text-surface";
  const active = tone === "dark" ? "bg-forest text-surface" : "bg-surface text-forest";
  const frame = tone === "dark" ? "border-line bg-surface/60" : "border-forest-800 bg-forest-900/40";

  return (
    <nav aria-label={m.language.label} className={className}>
      <ul className={`flex items-center rounded-[10px] border p-0.5 ${frame}`}>
        {locales.map((l) => (
          <li key={l}>
            <Link
              href={rest === "/" ? `/${l}` : `/${l}${rest}`}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? "true" : undefined}
              title={localeNames[l]}
              onClick={() => {
                document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=31536000; samesite=lax`;
              }}
              className={`label-mono block rounded-[8px] px-2 py-1.5 !text-[0.7rem] transition-colors duration-200 ${l === locale ? active : idle}`}
            >
              <span className="sr-only">{localeNames[l]}</span>
              <span aria-hidden>{localeLabels[l]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
