import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { getLegalContent } from "@/content/legal";
import { getLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const doc = getLegalContent(locale).privacy;
  return pageMetadata(locale, "/privacy", { title: doc.title, description: doc.lead });
}

export default async function Page() {
  const locale = await getLocale();
  return <LegalPage locale={locale} legal={getLegalContent(locale)} name="privacy" />;
}
