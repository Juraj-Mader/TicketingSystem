import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { totalTickets } from "@/content/catalogue";
import { getDemoCatalogue } from "@/content/demoCatalogue.server";
import { sortByDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { EventsBrowser } from "@/components/events/EventsBrowser";
import { EventCard } from "@/components/events/EventCard";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const m = getMessages(locale);
  return pageMetadata(locale, "/events", { title: m.eventsPage.title.replace(/\.$/, ""), description: m.eventsPage.lead });
}

export default async function EventsPage() {
  const locale = await getLocale();
  const m = getMessages(locale);
  const catalogue = await getDemoCatalogue();
  return (
    <>
      <PageHeader kicker={m.eventsPage.kicker} title={m.eventsPage.title} lead={m.eventsPage.lead} />
      <section className="site-container pb-24">
        {/* The filters read the URL; until then (and without JavaScript) all events are listed */}
        <Suspense
          fallback={
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {sortByDate(catalogue).map((event) => (
                <li key={event.eventId}>
                  <EventCard event={event} total={totalTickets(event)} locale={locale} m={m} className="h-full" />
                </li>
              ))}
            </ul>
          }
        >
          <EventsBrowser initial={catalogue} />
        </Suspense>
      </section>
    </>
  );
}
