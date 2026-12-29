"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useEvents } from "@/lib/useEvents";
import { formatDate, formatNumber, sortByDate } from "@/lib/format";
import { useI18n } from "@/components/providers/I18nProvider";
import type { EventInventory, Venue } from "@/lib/api/types";
import type { HomeContent } from "@/content/home";

function Row({ venue, index, events, c }: { venue: Venue; index: number; events: EventInventory[]; c: HomeContent["venues"] }) {
  const { locale } = useI18n();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className="border-b border-line">
      <h3 className="!text-base !tracking-normal">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          aria-label={`${venue.name}, ${venue.city}. ${c.upcoming}: ${events.length}`}
          onClick={() => setOpen(!open)}
          className="group/row relative grid w-full grid-cols-[2.2rem_minmax(0,1fr)_auto] items-center gap-x-4 py-5 text-left md:grid-cols-[3rem_minmax(0,2fr)_minmax(0,1fr)_7rem_5rem_1.5rem]"
        >
          <span aria-hidden className="absolute inset-y-1 -left-3 -right-3 -z-10 origin-left scale-x-0 rounded-[12px] bg-surface transition-transform duration-500 ease-[var(--ease-print)] group-hover/row:scale-x-100" />
          <span className="label-mono text-muted">{String(index + 1).padStart(2, "0")}</span>
          <span className="min-w-0">
            <span className="block font-display text-[1.05rem] font-bold tracking-[-0.02em] text-forest transition-transform duration-500 ease-[var(--ease-print)] group-hover/row:translate-x-1 md:text-lg">
              {venue.name}
            </span>
            <span className="block truncate text-sm text-muted md:hidden">
              {venue.city}, {venue.country} · {formatNumber(venue.totalCapacity, locale)}
            </span>
            <span className="hidden truncate text-sm text-muted md:block">{venue.address}</span>
          </span>
          <span className="hidden text-ink md:block">
            {venue.city} <span className="label-mono text-muted">{venue.country}</span>
          </span>
          <span className="hidden text-right font-mono text-sm text-ink md:block">{formatNumber(venue.totalCapacity, locale)}</span>
          <span className="flex items-center justify-end gap-3 md:justify-center">
            <span className={`grid min-w-7 place-items-center rounded-full px-2 font-mono text-xs font-semibold leading-6 ${events.length ? "bg-forest text-surface" : "bg-line text-muted"}`}>
              {events.length}
            </span>
            <ChevronDown aria-hidden className={`size-5 text-forest transition-transform duration-300 md:hidden ${open ? "rotate-180" : ""}`} />
          </span>
          <ChevronDown aria-hidden className={`hidden size-5 text-forest transition-transform duration-300 md:block ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <div id={id} className={`grid transition-[grid-template-rows] duration-500 ease-[var(--ease-print)] ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden" inert={!open}>
          {events.length === 0 ? (
            <p className="pb-6 pl-[3.2rem] text-sm text-muted md:pl-16">{c.noEvents}</p>
          ) : (
            <ul className="grid grid-cols-1 gap-2 pb-6 pl-[3.2rem] md:grid-cols-2 md:pl-16">
              {events.map((event) => (
                <li key={event.eventId}>
                  <Link href={`/${locale}/events/${event.eventId}`} className="flex items-baseline gap-3 rounded-[10px] border border-line bg-surface px-4 py-3 transition-colors hover:border-forest">
                    <span className="label-mono shrink-0 text-stamp-ink">{formatDate(event.startsAt, locale, { day: "2-digit", month: "2-digit" })}</span>
                    <span className="truncate font-medium text-forest">{event.event}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </li>
  );
}

// Venues as a ledger: one row each, opening to that venue's events
export function VenuesLedger({ venues, initial, c }: { venues: Venue[]; initial: EventInventory[]; c: HomeContent["venues"] }) {
  const events = sortByDate(useEvents(initial));
  return (
    <div>
      <div aria-hidden className="label-mono hidden grid-cols-[3rem_minmax(0,2fr)_minmax(0,1fr)_7rem_5rem_1.5rem] gap-x-4 border-b border-forest pb-3 !text-[0.68rem] text-muted md:grid">
        <span>#</span>
        <span>{c.venue}</span>
        <span>{c.city}</span>
        <span className="text-right">{c.capacity}</span>
        <span className="text-center">{c.upcoming}</span>
        <span />
      </div>
      <ul className="border-t border-forest md:border-t-0">
        {venues.map((venue, i) => (
          <Row key={venue.id} venue={venue} index={i} events={events.filter((e) => e.venue.id === venue.id)} c={c} />
        ))}
      </ul>
    </div>
  );
}
