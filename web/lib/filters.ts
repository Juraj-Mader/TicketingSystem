import { eventCategories, type EventCategory, type EventInventory } from "./api/types";
import { sortByDate } from "./format";

export interface EventFilters {
  category?: EventCategory;
  city?: string;
  from?: string; // YYYY-MM-DD, inclusive
  to?: string; // YYYY-MM-DD, inclusive
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function parseFilters(params: URLSearchParams): EventFilters {
  const category = params.get("category") ?? "";
  const city = params.get("city")?.trim() ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  return {
    category: (eventCategories as string[]).includes(category) ? (category as EventCategory) : undefined,
    city: city ? city.slice(0, 60) : undefined,
    from: isoDate.test(from) ? from : undefined,
    to: isoDate.test(to) ? to : undefined,
  };
}

export function filterEvents<T extends EventInventory>(events: T[], f: EventFilters): T[] {
  return sortByDate(
    events.filter((e) => {
      const day = e.startsAt.slice(0, 10);
      return (
        (!f.category || e.category === f.category) &&
        (!f.city || e.venue.city === f.city) &&
        (!f.from || day >= f.from) &&
        (!f.to || day <= f.to)
      );
    }),
  );
}

export function toQuery(f: EventFilters): string {
  const params = new URLSearchParams();
  for (const key of ["category", "city", "from", "to"] as const) {
    const value = f[key];
    if (value) params.set(key, value);
  }
  return params.toString();
}
