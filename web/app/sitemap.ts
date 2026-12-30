import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { languageAlternates } from "@/lib/seo";
import { events } from "@/content/catalogue";
import { site } from "@/content/site";

// Every public page in every language, with its translations. My tickets is personal and left out.
const paths = ["", "/events", "/venues", "/help", "/under-the-hood", "/privacy", "/cookies", "/terms", ...events.map((e) => `/events/${e.eventId}`)];

export default function sitemap(): MetadataRoute.Sitemap {
  const absolute = (path: string) => `${site.url}${path}`;
  return paths.flatMap((path) =>
    locales.map((locale) => {
      const { languages } = languageAlternates(locale, path);
      return {
        url: absolute(`/${locale}${path}`),
        lastModified: site.legalUpdated,
        changeFrequency: path.startsWith("/events") ? ("weekly" as const) : ("monthly" as const),
        priority: path === "" ? 1 : path === "/events" ? 0.9 : 0.6,
        alternates: { languages: Object.fromEntries(Object.entries(languages).map(([l, p]) => [l, absolute(p)])) },
      };
    }),
  );
}
