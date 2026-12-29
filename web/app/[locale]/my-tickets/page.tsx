import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { getDemoCatalogue } from "@/content/demoCatalogue.server";
import { PageHeader } from "@/components/ui/PageHeader";
import { MyTickets } from "@/components/tickets/MyTickets";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const m = getMessages(locale);
  // Personal page: nothing here for search engines
  return pageMetadata(locale, "/my-tickets", { title: m.myTickets.kicker, description: m.myTickets.lead, noindex: true });
}

export default async function MyTicketsPage() {
  const m = getMessages(await getLocale());
  return (
    <>
      <PageHeader kicker={m.myTickets.kicker} title={m.myTickets.title} lead={m.myTickets.lead} />
      <section className="site-container pb-24">
        <div className="max-w-4xl">
          <MyTickets catalogue={await getDemoCatalogue()} />
        </div>
      </section>
    </>
  );
}
