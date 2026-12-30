"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localeLabels, localeNames, locales, stripLocale } from "@/lib/i18n";
import { useI18n } from "@/components/providers/I18nProvider";

// SK / CZ / EN. Remembers the choice in the strictly necessary NEXT_LOCALE cookie (used for "/").
export function LanguageSwitcher() {
  const { locale, m } = useI18n();
  const pathname = usePathname() ?? `/${locale}`;
  const rest = stripLocale(pathname);

  return (
    <nav aria-label={m.language.label}>
      <ul className="flex gap-1">
        {locales.map((l) => (
          <li key={l}>
            <Link
              href={rest === "/" ? `/${l}` : `/${l}${rest}`}
              prefetch={false}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? "true" : undefined}
              title={localeNames[l]}
              onClick={() => {
                document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=31536000; samesite=lax`;
              }}
              className={`block border px-2 py-1 font-semibold leading-snug ${l === locale ? "border-gold bg-gold text-ink [text-shadow:none]" : "border-current/40 hover:border-current"}`}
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
