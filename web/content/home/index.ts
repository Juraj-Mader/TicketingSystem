import en, { type HomeContent } from "./en";
import sk from "./sk";
import cs from "./cs";
import type { Locale } from "@/lib/i18n";

const all: Record<Locale, HomeContent> = { en, sk, cs };

export function getHomeContent(locale: Locale): HomeContent {
  return all[locale];
}

export type { HomeContent };
