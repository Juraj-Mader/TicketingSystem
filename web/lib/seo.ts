import type { Metadata } from "next";
import { intlLocales, locales, type Locale } from "./i18n";

// Canonical URL for this language, plus the same page in the others (hreflang). Relative URLs
// resolve against metadataBase (NEXT_PUBLIC_SITE_URL).
export function languageAlternates(locale: Locale, path: string) {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = `/${l}${path}`;
  languages["x-default"] = `/en${path}`;
  return { canonical: `/${locale}${path}`, languages };
}

export function pageMetadata(
  locale: Locale,
  path: string,
  { title, description, absoluteTitle = false, noindex = false }: { title: string; description: string; absoluteTitle?: boolean; noindex?: boolean },
): Metadata {
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: languageAlternates(locale, path),
    openGraph: {
      type: "website",
      siteName: "Perfora",
      title,
      description,
      url: `/${locale}${path}`,
      locale: intlLocales[locale].replace("-", "_"),
      // Set here because a page's own openGraph replaces the image the [locale] segment provides
      images: [{ url: `/${locale}/opengraph-image`, width: 1200, height: 630, alt: "Perfora" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [`/${locale}/opengraph-image`] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
