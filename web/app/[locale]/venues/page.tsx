import type { Metadata } from "next";
import { EventRow } from "@/components/events/EventRow";
import { venues } from "@/content/catalogue";
import { getDemoCatalogue } from "@/content/demoCatalogue.server";
import { formatDate, formatNumber, sortByDate } from "@/lib/format";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const m = getMessages(locale);
  return pageMetadata(locale, "/venues", { title: m.house.rooms.venues.title, description: m.venuesPage.description });
}

export default async function VenuesPage() {
  const locale = await getLocale();
  const m = getMessages(locale);
  const events = sortByDate(await getDemoCatalogue());
  const cities = [...new Set(venues.map((v) => v.city))].sort((a, b) => a.localeCompare(b, locale));
  return (
    <>
      <h1>{m.house.rooms.venues.title}</h1>
      <p className="mt-2">{m.house.venues}</p>
      {cities.map((city) => (
        <section key={city} aria-label={city} className="mt-7">
          <h2 className="text-stamp-deep">{city}</h2>
          {venues
            .filter((venue) => venue.city === city)
            .map((venue) => (
              <div key={venue.id} className="mt-3">
                <h3>{venue.name}</h3>
                <p className="mb-2 text-[0.92rem] text-muted">
                  {venue.address}. {m.event.capacity}: {formatNumber(venue.totalCapacity, locale)}
                </p>
                <ul>
                  {events
                    .filter((event) => event.venue.id === venue.id)
                    .map((event) => (
                      <EventRow
                        key={event.eventId}
                        href={`/${locale}/events/${event.eventId}`}
                        date={formatDate(event.startsAt, locale, { day: "numeric", month: "short" })}
                        title={event.event}
                      >
                        {m.categories[event.category].title}
                      </EventRow>
                    ))}
                </ul>
              </div>
            ))}
        </section>
      ))}
    </>
  );
}
