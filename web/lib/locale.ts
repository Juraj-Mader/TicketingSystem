import { locale as localeParam } from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "./i18n";

// The current page's locale, for Server Components (from the [locale] segment)
export async function getLocale(): Promise<Locale> {
  const value = await localeParam();
  if (!value || !hasLocale(value)) {
    notFound();
  }
  return value;
}
