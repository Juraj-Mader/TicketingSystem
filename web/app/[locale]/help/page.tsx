import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { JsonLd } from "@/components/seo/JsonLd";
import { getHomeContent } from "@/content/home";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { pageMetadata } from "@/lib/seo";
import { faqLd } from "@/lib/structuredData";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return pageMetadata(locale, "/help", { title: getMessages(locale).house.rooms.help.title, description: getHomeContent(locale).help.lead });
}

export default async function HelpPage() {
  const locale = await getLocale();
  const { faq, help } = getHomeContent(locale);
  return (
    <>
      <JsonLd data={faqLd(faq.items)} />
      <h1>{getMessages(locale).house.rooms.help.title}</h1>
      <div className="mt-4 border-b-2 border-dashed border-tear">
        {faq.items.map((item) => (
          <details key={item.q} className="border-t-2 border-dashed border-tear">
            <summary className="cursor-pointer py-3 font-semibold leading-snug">{item.q}</summary>
            <p className="pb-4">{item.a}</p>
          </details>
        ))}
      </div>
      <h2 className="mt-8">{help.title}</h2>
      <p className="mb-5 mt-2">{help.lead}</p>
      <ContactForm />
    </>
  );
}
