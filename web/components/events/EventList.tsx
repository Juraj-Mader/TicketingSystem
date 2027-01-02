import { EventRow } from "./EventRow";
import { totalTickets } from "@/content/catalogue";
import type { EventInventory } from "@/lib/api/types";
import { formatDate, formatPrice } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";

export function EventList({ events, locale, m }: { events: EventInventory[]; locale: Locale; m: Messages }) {
  return (
    <ul>
      {events.map((event) => {
        const few = event.capacity < 50 || event.capacity / totalTickets(event) < 0.05;
        const note = event.capacity <= 0 ? m.event.soldOut : few ? m.event.lastTickets : "";
        return (
          <EventRow
            key={event.eventId}
            href={`/${locale}/events/${event.eventId}`}
            date={formatDate(event.startsAt, locale, { day: "numeric", month: "short" })}
            title={event.event}
          >
            {event.venue.city}, {formatPrice(event.ticketPrice, locale)}
            {note && <strong className="font-semibold text-stamp-deep"> · {note}</strong>}
          </EventRow>
        );
      })}
    </ul>
  );
}
