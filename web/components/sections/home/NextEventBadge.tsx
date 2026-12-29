"use client";

import Link from "next/link";
import { useEvents } from "@/lib/useEvents";
import { dateParts, formatNumber, sortByDate } from "@/lib/format";
import { useI18n } from "@/components/providers/I18nProvider";
import type { EventInventory } from "@/lib/api/types";

// "Next up: Danube Classic · 3 880 seats left", with the live count
export function NextEventBadge({ initial, label, seatsLeft }: { initial: EventInventory[]; label: string; seatsLeft: string }) {
  const { locale } = useI18n();
  const next = sortByDate(useEvents(initial)).find((e) => e.capacity > 0);
  if (!next) return null;
  const d = dateParts(next.startsAt, locale);
  return (
    <Link
      href={`/${locale}/events/${next.eventId}`}
      className="group inline-flex max-w-full items-center gap-3 rounded-[12px] border border-line bg-surface/80 py-2 pl-2 pr-4 backdrop-blur-sm transition-colors hover:border-forest/40"
    >
      <span className="grid shrink-0 place-items-center rounded-[8px] bg-forest px-2 py-1 text-center text-surface">
        <span className="font-display text-sm font-extrabold leading-none">{d.day}</span>
        <span className="label-mono !text-[0.58rem] leading-none">{d.month}</span>
      </span>
      <span className="min-w-0 text-sm leading-tight">
        <span className="label-mono block !text-[0.62rem] text-stamp-ink">{label}</span>
        <span className="block truncate font-medium text-ink group-hover:text-forest">{next.event}</span>
        <span className="block text-muted">
          <span className="font-mono font-semibold text-forest">{formatNumber(next.capacity, locale)}</span> {seatsLeft}
        </span>
      </span>
    </Link>
  );
}
