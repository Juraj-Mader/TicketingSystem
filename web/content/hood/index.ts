import en, { type HoodContent } from "./en";
import sk from "./sk";
import cs from "./cs";
import type { Locale } from "@/lib/i18n";

const all: Record<Locale, HoodContent> = { en, sk, cs };

export function getHoodContent(locale: Locale): HoodContent {
  return all[locale];
}

export type { HoodContent };
