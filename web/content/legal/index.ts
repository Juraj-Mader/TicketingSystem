import en, { type LegalContent } from "./en";
import sk from "./sk";
import cs from "./cs";
import type { Locale } from "@/lib/i18n";
import { site } from "@/content/site";
import { fill } from "@/lib/format";

const all: Record<Locale, LegalContent> = { en, sk, cs };

export function getLegalContent(locale: Locale): LegalContent {
  return all[locale];
}

// Puts the operator's details into a legal sentence
export function withOperator(text: string): string {
  return fill(text, {
    operator: site.operator.name,
    address: site.operator.address,
    companyId: site.operator.companyId,
    email: site.operator.email,
  });
}

export type { LegalContent };
