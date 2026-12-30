"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { EventList } from "./EventList";
import { useI18n } from "@/components/providers/I18nProvider";
import { venues } from "@/content/catalogue";
import { eventCategories, type EventCategory, type EventInventory } from "@/lib/api/types";
import { filterEvents, parseFilters, toQuery, type EventFilters } from "@/lib/filters";
import { useEvents } from "@/lib/useEvents";

const cities = [...new Set(venues.map((v) => v.city))].sort((a, b) => a.localeCompare(b));
const field = "mt-1 block h-11 w-full border-[1.5px] border-tear bg-surface px-2.5 text-[0.95rem] text-ink";

// Filters live in the URL (?category=&city=&from=&to=), so a filtered list can be shared
export function EventsBrowser({ initial }: { initial: EventInventory[] }) {
  const { locale, m } = useI18n();
  const t = m.eventsPage;
  const router = useRouter();
  const pathname = usePathname();
  const filters = parseFilters(new URLSearchParams(useSearchParams().toString()));
  const events = filterEvents(useEvents(initial), filters);
  const active = Object.values(filters).some(Boolean);

  const update = (next: EventFilters) => {
    const query = toQuery(next);
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <>
      <div role="group" aria-label={t.filters} className="mt-5 grid grid-cols-2 gap-3">
        <label className="text-sm font-medium">
          {t.category}
          <select value={filters.category ?? ""} onChange={(e) => update({ ...filters, category: (e.target.value as EventCategory) || undefined })} className={field}>
            <option value="">{t.allCategories}</option>
            {eventCategories.map((category) => (
              <option key={category} value={category}>
                {m.categories[category].title}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          {t.city}
          <select value={filters.city ?? ""} onChange={(e) => update({ ...filters, city: e.target.value || undefined })} className={field}>
            <option value="">{t.allCities}</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          {t.from}
          <input type="date" value={filters.from ?? ""} max={filters.to} onChange={(e) => update({ ...filters, from: e.target.value || undefined })} className={field} />
        </label>
        <label className="text-sm font-medium">
          {t.to}
          <input type="date" value={filters.to ?? ""} min={filters.from} onChange={(e) => update({ ...filters, to: e.target.value || undefined })} className={field} />
        </label>
      </div>
      <div className="mb-2 mt-5 flex min-h-6 items-center justify-between gap-4 text-sm">
        <p aria-live="polite">
          {t.results}: <b>{events.length}</b>
        </p>
        {active && (
          <button type="button" onClick={() => update({})} className="cursor-pointer font-medium text-forest underline underline-offset-4">
            {t.clear}
          </button>
        )}
      </div>
      <EventList events={events} locale={locale} m={m} />
      {events.length === 0 && <p className="border-t-2 border-dashed border-tear py-6 text-muted">{t.none}</p>}
    </>
  );
}
