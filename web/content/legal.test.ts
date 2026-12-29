import { describe, expect, it } from "vitest";
import { getLegalContent, withOperator } from "./legal";
import { site } from "./site";
import { locales } from "@/lib/i18n";

// Every string in a legal page, as a visitor reads it (operator details filled in)
function legalTexts(locale: (typeof locales)[number]): string[] {
  const texts: string[] = [];
  const walk = (value: unknown) => {
    if (typeof value === "string") texts.push(withOperator(value));
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") Object.values(value).forEach(walk);
  };
  walk(getLegalContent(locale));
  return texts;
}

describe("legal pages", () => {
  it.each(locales)("leave no placeholder for the visitor to see (%s)", (locale) => {
    for (const text of legalTexts(locale)) {
      expect(text).not.toMatch(/\[[^\]]+\]/);
      expect(text).not.toMatch(/\{(operator|address|companyId|email)\}/);
    }
  });

  // Perfora is invented, so its .example addresses reach no one: privacy requests need a way that works
  it.each(locales)("never send a visitor to an address that cannot receive mail (%s)", (locale) => {
    for (const text of legalTexts(locale)) {
      expect(text).not.toMatch(/@[\w.-]+\.example\b/);
    }
  });
});

describe("social links", () => {
  it("point to pages of this project, not to a network's home page", () => {
    for (const url of Object.values(site.social)) {
      expect(new URL(url).pathname).not.toBe("/");
    }
  });
});
