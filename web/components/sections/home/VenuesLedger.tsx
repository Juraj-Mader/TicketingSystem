"use client";

import Link from "next/link";
import { useId, useState, type CSSProperties } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import { hover } from "@/components/ui/hover";
import { useEvents } from "@/lib/useEvents";
import { formatDate, formatNumber, sortByDate } from "@/lib/format";
import { useI18n } from "@/components/providers/I18nProvider";
import type { EventInventory, Venue } from "@/lib/api/types";
import type { HomeContent } from "@/content/home";

// One part of the torn ticket. The outer corners of the row are rounder than those along the tears.
const part = "flex min-w-0 flex-col justify-center rounded-[6px] border px-4 py-3.5";
const label = "label-mono !text-[0.62rem]";

function Row({ venue, index, events, c }: { venue: Venue; index: number; events: EventInventory[]; c: HomeContent["venues"] }) {
  const { locale } = useI18n();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li>
      <h3 className="!text-base !tracking-normal">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          aria-label={`${venue.name}, ${venue.city}. ${c.upcoming}: ${events.length}`}
          onClick={() => setOpen(!open)}
          className="group/row grid w-full grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.1fr)] gap-1.5 text-left md:grid-cols-[minmax(0,1fr)_13rem_9rem_9rem]"
        >
          <span
            className={`btn-fill col-span-3 border-line active:!transform-none !flex-row items-center !justify-start gap-4 bg-surface [--fill:var(--color-sage)] group-hover/row:[background-size:100%_100%] max-md:rounded-t-[16px] md:col-span-1 md:rounded-l-[16px] ${part}`}
          >
            <span aria-hidden className="label-mono shrink-0 text-muted">{String(index + 1).padStart(2, "0")}</span>
            <span className="min-w-0">
              <span className="block font-display text-[1.05rem] font-bold leading-snug tracking-[-0.02em] text-forest md:text-lg">{venue.name}</span>
              <span className="block truncate font-sans text-sm font-normal tracking-normal text-muted">{venue.address}</span>
            </span>
          </span>
          <span className={`border-sage-deep bg-sage max-md:rounded-bl-[16px] ${part}`}>
            <span className={`${label} text-muted`}>{c.city}</span>
            <span className="mt-1 flex items-center gap-1.5 font-sans font-medium tracking-normal text-forest">
              <MapPin aria-hidden className="size-4 shrink-0 max-sm:hidden" />
              <span className="truncate">{venue.city}</span>
              <span className="label-mono !text-[0.62rem] text-muted max-sm:hidden">{venue.country}</span>
            </span>
          </span>
          <span className={`border-line bg-surface ${part}`}>
            <span className={`${label} text-muted`}>{c.capacity}</span>
            <span className="mt-1 font-mono text-sm font-semibold leading-[1.8] text-ink">{formatNumber(venue.totalCapacity, locale)}</span>
          </span>
          <span className={`relative rounded-br-[16px] pr-10 md:rounded-tr-[16px] ${part} ${events.length ? "border-forest bg-forest text-surface" : "border-line bg-line/60 text-muted"}`}>
            <span className={`${label} ${events.length ? "text-sage" : "text-muted"}`}>{c.upcoming}</span>
            <span className="mt-1 font-mono text-sm font-semibold leading-[1.8]">{events.length}</span>
            <ChevronDown aria-hidden className={`absolute right-3 top-1/2 size-5 -translate-y-1/2 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
          </span>
        </button>
      </h3>
      <div id={id} className={`grid transition-[grid-template-rows] duration-500 ease-[var(--ease-print)] ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden" inert={!open}>
          {events.length === 0 ? (
            <p className="px-4 pb-4 pt-3 text-sm text-muted">{c.noEvents}</p>
          ) : (
            <ul className="grid grid-cols-1 gap-1.5 pb-4 pt-1.5 md:grid-cols-2">
              {events.map((event) => (
                <li key={event.eventId}>
                  <Link href={`/${locale}/events/${event.eventId}`} className={`flex items-baseline gap-3 rounded-[6px] border border-line bg-surface px-4 py-3 ${hover.quiet}`}>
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

// Closed rows on wide screens, and the gaps between them
const listHeight = (rows: number) => `${rows * 74.75 + (rows - 1) * 12}px`;

// Venues as a ledger: each one a ticket torn into parts (venue, city, capacity, events), opening to that venue's events
export function VenuesLedger({ venues, initial, c }: { venues: Venue[]; initial: EventInventory[]; c: HomeContent["venues"] }) {
  const events = sortByDate(useEvents(initial));
  return (
    // Off screen the browser skips drawing this long list, which makes scrolling smoother. It needs the exact height
    // for that, so narrow screens, where names wrap, do without. The margin keeps focus outlines from being cut off.
    <ul
      className="grid gap-3 lg:[contain-intrinsic-size:auto_var(--list-height)] lg:[content-visibility:auto] lg:[overflow-clip-margin:0.5rem]"
      style={{ "--list-height": listHeight(venues.length) } as CSSProperties}
    >
      {venues.map((venue, i) => (
        <Row key={venue.id} venue={venue} index={i} events={events.filter((e) => e.venue.id === venue.id)} c={c} />
      ))}
    </ul>
  );
}
