import en, { type Messages } from "@/messages/en";
import sk from "@/messages/sk";
import cs from "@/messages/cs";
import type { Locale } from "./i18n";

const all: Record<Locale, Messages> = { en, sk, cs };

export function getMessages(locale: Locale): Messages {
  return all[locale];
}

export type { Messages };
