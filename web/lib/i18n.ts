// The site's three languages. The URL segment for Czech is "cs" (its ISO code); the switcher shows "CZ".
export const locales = ["sk", "cs", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const localeLabels: Record<Locale, string> = { sk: "SK", cs: "CZ", en: "EN" };
export const localeNames: Record<Locale, string> = { sk: "Slovenčina", cs: "Čeština", en: "English" };

// Used for Intl formatting of dates, numbers and prices
export const intlLocales: Record<Locale, string> = { sk: "sk-SK", cs: "cs-CZ", en: "en-GB" };

export function hasLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

// "/sk/events" -> "/events"; anything without a locale stays as it is
export function stripLocale(pathname: string): string {
  const [, first, ...rest] = pathname.split("/");
  if (first && hasLocale(first)) {
    return "/" + rest.join("/");
  }
  return pathname;
}

export function localizedPath(locale: Locale, path: string): string {
  const clean = path.startsWith("/") ? path : "/" + path;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}
