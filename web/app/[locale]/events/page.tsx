import type { Metadata } from "next";
import { Suspense } from "react";
import { EventList } from "@/components/events/EventList";
import { EventsBrowser } from "@/components/events/EventsBrowser";
import { getDemoCatalogue } from "@/content/demoCatalogue.server";
import { sortByDate } from "@/lib/format";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const m = getMessages(locale);
  return pageMetadata(locale, "/events", { title: m.house.rooms.events.title, description: m.eventsPage.lead });
}

export default async function EventsPage() {
  const locale = await getLocale();
  const m = getMessages(locale);
  const catalogue = await getDemoCatalogue();
  return (
    <>
      <h1>{m.house.rooms.events.title}</h1>
      <p className="mt-2">{m.house.venues}</p>
      {/* The filters read the URL; until then (and without JavaScript) all events are listed */}
      <Suspense
        fallback={
          <div className="mt-5">
            <EventList events={sortByDate(catalogue)} locale={locale} m={m} />
          </div>
        }
      >
        <EventsBrowser initial={catalogue} />
      </Suspense>
    </>
  );
}
