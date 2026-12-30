import type { Metadata } from "next";
import { MyTickets } from "@/components/tickets/MyTickets";
import { getDemoCatalogue } from "@/content/demoCatalogue.server";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const m = getMessages(locale);
  // Personal page: nothing here for search engines
  return pageMetadata(locale, "/my-tickets", { title: m.house.rooms.mine.title, description: m.myTickets.lead, noindex: true });
}

export default async function MyTicketsPage() {
  const m = getMessages(await getLocale());
  return (
    <>
      <h1>{m.house.rooms.mine.title}</h1>
      <MyTickets catalogue={await getDemoCatalogue()} />
    </>
  );
}
