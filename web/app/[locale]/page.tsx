import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationLd, websiteLd } from "@/lib/structuredData";
import { pageMetadata } from "@/lib/seo";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { getHomeContent } from "@/content/home";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const c = getHomeContent(locale);
  return pageMetadata(locale, "", { title: c.meta.title, description: c.meta.description, absoluteTitle: true });
}

// The whole house: components/house/House.tsx draws it around this text
export default async function HomePage() {
  const locale = await getLocale();
  const c = getHomeContent(locale);
  return (
    <>
      <JsonLd data={organizationLd()} />
      <JsonLd data={websiteLd(locale, c.meta.description)} />
      <h1>{c.hero.title}</h1>
      <p className="mt-2 leading-normal">{getMessages(locale).house.lead}</p>
    </>
  );
}
