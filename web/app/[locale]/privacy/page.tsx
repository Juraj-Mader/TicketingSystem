import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { getLegalContent } from "@/content/legal";
import { LegalPage } from "@/components/legal/LegalPage";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const doc = getLegalContent(locale).privacy;
  return pageMetadata(locale, "/privacy", { title: doc.title, description: doc.lead });
}

export default async function Page() {
  const locale = await getLocale();
  const legal = getLegalContent(locale);
  return <LegalPage locale={locale} legal={legal} doc={legal.privacy} kicker={getMessages(locale).footer.legal} />;
}
