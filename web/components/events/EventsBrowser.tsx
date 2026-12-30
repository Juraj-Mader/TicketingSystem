"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { EventCard } from "./EventCard";
import { hover } from "@/components/ui/hover";
import { useEvents } from "@/lib/useEvents";
import { filterEvents, parseFilters, toQuery, type EventFilters } from "@/lib/filters";
import { totalTickets, venues } from "@/content/catalogue";
import { useI18n } from "@/components/providers/I18nProvider";
import { eventCategories, type EventInventory } from "@/lib/api/types";

const cities = [...new Set(venues.map((v) => v.city))].sort((a, b) => a.localeCompare(b));

const field =
  "mt-1.5 block h-11 w-full rounded-[10px] border border-line bg-surface px-3 text-[0.95rem] text-ink outline-none transition-[border-color,box-shadow] focus:border-forest focus:shadow-[0_0_0_4px_rgba(30,58,43,.12)]";

// Filters live in the URL (?category=&city=&from=&to=), so the nav's category links and shared links work
export function EventsBrowser({ initial }: { initial: EventInventory[] }) {
  const { locale, m } = useI18n();
  const t = m.eventsPage;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const filters = parseFilters(new URLSearchParams(params.toString()));
  const events = filterEvents(useEvents(initial), filters);
  const active = Object.values(filters).some(Boolean);

  const update = (next: EventFilters) => {
    const query = toQuery(next);
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <div>
      <div role="group" aria-label={t.filters} className="rounded-[16px] border border-line bg-surface/70 p-4 sm:p-5">
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.category}>
          {[undefined, ...eventCategories].map((category) => {
            const selected = filters.category === category;
            return (
              <button
                key={category ?? "all"}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => update({ ...filters, category })}
                className={`relative h-10 whitespace-nowrap rounded-[10px] px-4 text-sm font-medium ${selected ? "text-surface transition-colors" : `text-ink ${hover.quiet}`}`}
              >
                {selected && (
                  <motion.span layoutId="category-pill" className="absolute inset-0 -z-0 rounded-[10px] bg-forest" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                )}
                <span className="relative">{category ? m.categories[category].title : t.allCategories}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="text-sm font-medium text-forest">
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
          <label className="text-sm font-medium text-forest">
            {t.from}
            <input type="date" value={filters.from ?? ""} max={filters.to} onChange={(e) => update({ ...filters, from: e.target.value || undefined })} className={field} />
          </label>
          <label className="text-sm font-medium text-forest">
            {t.to}
            <input type="date" value={filters.to ?? ""} min={filters.from} onChange={(e) => update({ ...filters, to: e.target.value || undefined })} className={field} />
          </label>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between gap-4">
        <p className="label-mono text-muted" aria-live="polite">
          {t.results}: <span className="text-forest">{events.length}</span>
        </p>
        {active && (
          <button type="button" onClick={() => update({})} className="inline-flex items-center gap-1.5 text-sm font-medium text-forest underline-offset-4 hover:underline">
            <X aria-hidden className="size-4" />
            {t.clear}
          </button>
        )}
      </div>

      <LayoutGroup>
        <motion.ul layout={!reduce} className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {events.map((event) => (
              <motion.li
                key={event.eventId}
                layout={!reduce}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={reduce ? { duration: 0.12 } : { type: "spring", stiffness: 300, damping: 30 }}
              >
                <EventCard event={event} total={totalTickets(event)} locale={locale} m={m} className="h-full" />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      </LayoutGroup>
      {events.length === 0 && <p className="mt-10 rounded-[16px] border border-dashed border-line p-10 text-center text-muted">{t.none}</p>}
    </div>
  );
}
