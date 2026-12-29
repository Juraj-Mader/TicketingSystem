import Link from "next/link";
import { MapPin } from "lucide-react";
import { SeatsMeter } from "./SeatsMeter";
import { dateParts, formatPrice, formatTime } from "@/lib/format";
import type { EventInventory } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";

// An event as a ticket-shaped card: date stub, perforation, details and the seats meter.
// Hover lifts it and turns the tear line to the stamp colour.
export function EventCard({
  event,
  total,
  locale,
  m,
  className = "",
  draggable,
}: {
  event: EventInventory;
  total: number;
  locale: Locale;
  m: Messages;
  className?: string;
  draggable?: boolean;
}) {
  const d = dateParts(event.startsAt, locale);
  const sold = event.capacity <= 0;
  return (
    <Link
      href={`/${locale}/events/${event.eventId}`}
      draggable={draggable === false ? false : undefined}
      className={`group/card relative flex overflow-hidden rounded-[16px] border border-line bg-surface shadow-[0_1px_2px_rgba(20,35,25,.05)] transition-[transform,box-shadow,border-color] duration-500 ease-[var(--ease-print)] hover:-translate-y-1.5 hover:border-forest/30 hover:shadow-[0_22px_40px_-18px_rgba(20,35,25,.35)] ${className}`}
    >
      {/* Date stub */}
      <div className="flex w-[4.6rem] shrink-0 flex-col items-center justify-center bg-sage/70 px-2 py-5 text-forest">
        <span className="label-mono !text-[0.66rem] text-muted">{d.weekday}</span>
        <span className="font-display text-[1.9rem] font-extrabold leading-none tracking-[-0.04em]">{d.day}</span>
        <span className="label-mono !text-[0.7rem]">{d.month}</span>
      </div>
      {/* Tear line with notches */}
      <div aria-hidden className="relative w-0">
        <span className="absolute -left-[9px] -top-[9px] size-[18px] rounded-full border border-line bg-paper" />
        <span className="absolute -bottom-[9px] -left-[9px] size-[18px] rounded-full border border-line bg-paper" />
        <span className="absolute inset-y-3 -left-px border-l-2 border-dashed border-line transition-colors duration-500 group-hover/card:border-stamp" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4 pl-5">
        <div className="flex items-center justify-between gap-2">
          <span className="label-mono !text-[0.66rem] text-stamp-ink">{m.categories[event.category].title}</span>
          <span className="label-mono !text-[0.66rem] text-muted">{formatTime(event.startsAt, locale)}</span>
        </div>
        <h3 className="mt-2 line-clamp-2 !text-[1.05rem] leading-snug transition-colors group-hover/card:text-forest-900">{event.event}</h3>
        <p className="mt-1.5 flex items-center gap-1 truncate text-sm text-muted">
          <MapPin aria-hidden className="size-3.5 shrink-0" />
          <span className="truncate">
            {event.venue.name}, {event.venue.city}
          </span>
        </p>
        <div className="mt-auto pt-4">
          <SeatsMeter left={event.capacity} total={total} locale={locale} m={m} />
          <p className="mt-3 flex items-baseline justify-between">
            <span className={`font-display text-lg font-bold tracking-[-0.03em] ${sold ? "text-muted line-through" : "text-forest"}`}>
              {formatPrice(event.ticketPrice, locale)}
            </span>
            <span className="text-xs text-muted">{m.event.perTicket}</span>
          </p>
        </div>
      </div>
    </Link>
  );
}
