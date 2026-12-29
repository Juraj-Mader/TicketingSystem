import { intlLocales, type Locale } from "./i18n";

// The backend's startsAt is a local date-time without a zone ("2027-06-12T19:30:00"): it is the time
// at the venue. Format it as UTC so the visitor's own time zone never shifts it.
function venueTime(startsAt: string): Date {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(startsAt) ? startsAt : `${startsAt}Z`);
}

export function formatDate(startsAt: string, locale: Locale, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(intlLocales[locale], { timeZone: "UTC", ...options }).format(venueTime(startsAt));
}

export function formatEventDate(startsAt: string, locale: Locale) {
  return formatDate(startsAt, locale, { weekday: "short", day: "numeric", month: "long", year: "numeric" });
}

export function formatTime(startsAt: string, locale: Locale) {
  return formatDate(startsAt, locale, { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function dateParts(startsAt: string, locale: Locale) {
  return {
    day: formatDate(startsAt, locale, { day: "2-digit" }),
    month: formatDate(startsAt, locale, { month: "short" }).replace(".", ""),
    weekday: formatDate(startsAt, locale, { weekday: "short" }),
  };
}

// Prices are in EUR in every language (the backend has one currency)
export function formatPrice(amount: number, locale: Locale) {
  return new Intl.NumberFormat(intlLocales[locale], { style: "currency", currency: "EUR" }).format(amount);
}

export function formatNumber(value: number, locale: Locale) {
  return new Intl.NumberFormat(intlLocales[locale]).format(value);
}

// "{n} left" style templates; values are inserted by name
export function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

export function sortByDate<T extends { startsAt: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => venueTime(a.startsAt).getTime() - venueTime(b.startsAt).getTime());
}

// A moment in time (an ISO instant such as a booking's createdAt), in the visitor's own time zone
export function formatInstant(iso: string, locale: Locale, timeZone?: string) {
  return new Intl.DateTimeFormat(intlLocales[locale], {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(new Date(iso));
}
