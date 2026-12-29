import type { EventInventory, Venue } from "@/lib/api/types";

// The same catalogue as inventory-service's migration V2__insert_catalogue.sql: same ids, names, dates,
// prices and capacities, so the site shows the same events in sample-data and live mode.

export const venues: Venue[] = [
  { id: 1, name: "Tehelné pole", address: "Viktora Tegelhoffa 4", city: "Bratislava", country: "SK", totalCapacity: 22500 },
  { id: 2, name: "Zimný štadión Ondreja Nepelu", address: "Odbojárov 9", city: "Bratislava", country: "SK", totalCapacity: 10055 },
  { id: 3, name: "Steel Aréna", address: "Nerudova 12", city: "Košice", country: "SK", totalCapacity: 8378 },
  { id: 4, name: "Slovenské národné divadlo", address: "Pribinova 17", city: "Bratislava", country: "SK", totalCapacity: 900 },
  { id: 5, name: "Letisko Trenčín", address: "Areál letiska", city: "Trenčín", country: "SK", totalCapacity: 30000 },
  { id: 6, name: "Forum Karlín", address: "Pernerova 51", city: "Praha", country: "CZ", totalCapacity: 3000 },
  { id: 7, name: "O2 arena", address: "Českomoravská 2345/17", city: "Praha", country: "CZ", totalCapacity: 18000 },
  { id: 8, name: "Janáčkovo divadlo", address: "Rooseveltova 31", city: "Brno", country: "CZ", totalCapacity: 1100 },
  { id: 9, name: "Hala Rondo", address: "Křídlovická 34", city: "Brno", country: "CZ", totalCapacity: 7700 },
  { id: 10, name: "Lucerna", address: "Vodičkova 36", city: "Praha", country: "CZ", totalCapacity: 2500 },
  { id: 11, name: "Dolní Vítkovice", address: "Ruská 2993", city: "Ostrava", country: "CZ", totalCapacity: 25000 },
];

const venue = (id: number): Venue => {
  const found = venues.find((v) => v.id === id);
  if (!found) {
    throw new Error(`Unknown venue ${id}`);
  }
  return found;
};

// `capacity` here is each event's total; the demo starts with some tickets already sold (see soldAtStart)
export const events: EventInventory[] = [
  { eventId: 1, event: "Northbound Echoes", category: "CONCERT", startsAt: "2027-06-12T19:30:00", capacity: 22000, venue: venue(1), ticketPrice: 99.99 },
  { eventId: 2, event: "Danube Classic: All-Star Hockey Night", category: "SPORT", startsAt: "2027-01-23T17:00:00", capacity: 10000, venue: venue(2), ticketPrice: 34.0 },
  { eventId: 3, event: "Steel City Derby", category: "SPORT", startsAt: "2027-02-27T18:00:00", capacity: 8000, venue: venue(3), ticketPrice: 22.5 },
  { eventId: 4, event: "Hrom a ticho", category: "THEATRE", startsAt: "2027-02-14T19:00:00", capacity: 850, venue: venue(4), ticketPrice: 28.0 },
  { eventId: 5, event: "Midsummer Frequencies", category: "FESTIVAL", startsAt: "2027-07-08T12:00:00", capacity: 30000, venue: venue(5), ticketPrice: 129.0 },
  { eventId: 6, event: "Velvet Static", category: "CONCERT", startsAt: "2027-03-05T20:00:00", capacity: 3000, venue: venue(6), ticketPrice: 45.0 },
  { eventId: 7, event: "Orchestra of Lights", category: "CONCERT", startsAt: "2027-04-17T20:00:00", capacity: 17500, venue: venue(7), ticketPrice: 69.9 },
  { eventId: 8, event: "Hodinářova dcera", category: "THEATRE", startsAt: "2027-03-20T19:00:00", capacity: 1100, venue: venue(8), ticketPrice: 32.0 },
  { eventId: 9, event: "Brno Basket Finals Night", category: "SPORT", startsAt: "2027-05-15T18:30:00", capacity: 7500, venue: venue(9), ticketPrice: 19.0 },
  { eventId: 10, event: "Lucerna Late Session", category: "CONCERT", startsAt: "2027-02-06T21:00:00", capacity: 2500, venue: venue(10), ticketPrice: 39.0 },
  { eventId: 11, event: "Riverbank Folk Weekend", category: "FESTIVAL", startsAt: "2027-08-14T14:00:00", capacity: 25000, venue: venue(11), ticketPrice: 89.0 },
  { eventId: 12, event: "Neon Ballet", category: "THEATRE", startsAt: "2027-04-03T19:30:00", capacity: 2800, venue: venue(6), ticketPrice: 41.0 },
];

// Demo flavour only: tickets "already sold" when a visitor first arrives, so the seat meters look lived-in
// and one event is close to selling out (Lucerna Late Session: 9 left) to show what sold out looks like.
export const soldAtStart: Record<number, number> = {
  1: 14318,
  2: 6120,
  3: 5470,
  4: 702,
  5: 11840,
  6: 2205,
  7: 15960,
  8: 815,
  9: 3010,
  10: 2491,
  11: 6930,
  12: 1874,
};

// The demo catalogue: each event with its starting number of tickets left
export const demoCatalogue: EventInventory[] = events.map((event) => ({
  ...event,
  capacity: event.capacity - (soldAtStart[event.eventId] ?? 0),
}));

// An event's total number of tickets (the API returns only what is left). Unknown events: the venue's size.
export function totalTickets(event: EventInventory): number {
  const known = events.find((e) => e.eventId === event.eventId)?.capacity ?? event.venue.totalCapacity;
  return Math.max(known, event.capacity);
}
