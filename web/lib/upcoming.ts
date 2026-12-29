// The demo's events have fixed dates (the same as the backend's migration). So that sample-data mode never
// sells an evening that is already over, an event whose start has passed moves to the same day and time
// in the first year where it is still ahead. Dates are venue times without a zone, compared as UTC like
// lib/format.ts shows them.

function isLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function withYear(startsAt: string, year: number): string {
  const rest = startsAt.slice(4);
  // 29 February in a year without one: the 28th
  if (rest.startsWith("-02-29") && !isLeap(year)) {
    return `${year}-02-28${rest.slice(6)}`;
  }
  return `${year}${rest}`;
}

function startMs(startsAt: string): number {
  return Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(startsAt) ? startsAt : `${startsAt}Z`);
}

export function rollForward<T extends { startsAt: string }>(items: T[], now: number): T[] {
  return items.map((item) => {
    if (startMs(item.startsAt) > now) {
      return item;
    }
    const original = item.startsAt;
    let year = Number(original.slice(0, 4)) + 1;
    while (startMs(withYear(original, year)) <= now) {
      year += 1;
    }
    return { ...item, startsAt: withYear(original, year) };
  });
}
