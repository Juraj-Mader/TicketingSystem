import { site } from "@/content/site";
import type { Locale } from "./i18n";

// No Event markup anywhere: the events are invented and must not show up as real listings
const abs = (path: string) => `${site.url}${path}`;

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: site.url,
    logo: abs("/icon.svg"),
    email: site.operator.email,
    sameAs: [site.social.github],
  };
}

export function websiteLd(locale: Locale, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: abs(`/${locale}`),
    inLanguage: locale,
    description,
  };
}

export function faqLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function breadcrumbLd(crumbs: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, i) => ({ "@type": "ListItem", position: i + 1, name: crumb.name, item: abs(crumb.path) })),
  };
}
