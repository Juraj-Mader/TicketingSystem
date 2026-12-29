import type { Metadata } from "next";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { demoCatalogue } from "@/content/catalogue";
import { PageHeader } from "@/components/ui/PageHeader";
import { MyTickets } from "@/components/tickets/MyTickets";

export async function generateMetadata(): Promise<Metadata> {
  const m = getMessages(await getLocale());
  // Personal page: nothing here for search engines
  return { title: m.myTickets.kicker, description: m.myTickets.lead, robots: { index: false, follow: true } };
}

export default async function MyTicketsPage() {
  const m = getMessages(await getLocale());
  return (
    <>
      <PageHeader kicker={m.myTickets.kicker} title={m.myTickets.title} lead={m.myTickets.lead} />
      <section className="site-container pb-24">
        <div className="max-w-4xl">
          <MyTickets catalogue={demoCatalogue} />
        </div>
      </section>
    </>
  );
}
