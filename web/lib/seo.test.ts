import { describe, expect, it } from "vitest";
import { languageAlternates, pageMetadata } from "./seo";

describe("seo", () => {
  it("points every page at its own language as canonical and lists the others", () => {
    expect(languageAlternates("sk", "/events")).toEqual({
      canonical: "/sk/events",
      languages: { sk: "/sk/events", cs: "/cs/events", en: "/en/events", "x-default": "/en/events" },
    });
  });

  it("builds title, description, Open Graph and robots for a page", () => {
    const meta = pageMetadata("cs", "/my-tickets", { title: "Moje vstupenky", description: "Rezervace", noindex: true });
    expect(meta.title).toBe("Moje vstupenky");
    expect(meta.openGraph).toMatchObject({ url: "/cs/my-tickets", locale: "cs_CZ", siteName: "Perfora" });
    expect(meta.robots).toMatchObject({ index: false });
    expect(meta.openGraph).toMatchObject({ images: [{ url: "/cs/opengraph-image", width: 1200, height: 630 }] });
    expect(meta.twitter).toMatchObject({ images: ["/cs/opengraph-image"] });
  });
});
