import { beforeEach, describe, expect, it } from "vitest";
import { createMockApi, SETTLE_MS } from "./mock";
import { ApiError, type EventInventory, type TicketingApi } from "./types";

// An in-memory Storage, like the browser's localStorage
class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  key(index: number) {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const venue = { id: 1, name: "Test Hall", address: "Main 1", city: "Bratislava", country: "SK", totalCapacity: 100 };
const catalogue: EventInventory[] = [
  { eventId: 1, event: "Big Show", category: "CONCERT", startsAt: "2027-06-12T19:30:00", capacity: 50, venue, ticketPrice: 99.99 },
  { eventId: 2, event: "Last Seats", category: "THEATRE", startsAt: "2027-02-14T19:00:00", capacity: 3, venue, ticketPrice: 28 },
];

let storage: MemoryStorage;
let clock: number;
let api: TicketingApi;

function newApi() {
  return createMockApi({ storage, now: () => clock, catalogue });
}

async function problem(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) {
      return error;
    }
    throw error;
  }
  throw new Error("expected an ApiError");
}

beforeEach(() => {
  storage = new MemoryStorage();
  clock = Date.parse("2027-01-10T10:00:00Z");
  api = newApi();
});

describe("createBooking", () => {
  it("answers like the backend's 202: PENDING, no reason, price × count", async () => {
    const booking = await api.createBooking({ eventId: 1, ticketCount: 2 });

    expect(booking.status).toBe("PENDING");
    expect(booking.reason).toBeNull();
    expect(booking.eventId).toBe(1);
    expect(booking.ticketCount).toBe(2);
    expect(booking.totalPrice).toBe(199.98);
    expect(booking.bookingId).toMatch(/^[0-9a-f-]{36}$/);
    expect(Date.parse(booking.createdAt)).toBe(clock);
  });

  it("rejects 0 or 11 tickets as VALIDATION_FAILED", async () => {
    for (const ticketCount of [0, 11, 2.5]) {
      const error = await problem(api.createBooking({ eventId: 1, ticketCount }));
      expect(error.status).toBe(400);
      expect(error.problem.code).toBe("VALIDATION_FAILED");
    }
  });

  it("rejects more tickets than are left as NOT_ENOUGH_TICKETS", async () => {
    const error = await problem(api.createBooking({ eventId: 2, ticketCount: 4 }));
    expect(error.status).toBe(409);
    expect(error.problem.code).toBe("NOT_ENOUGH_TICKETS");
  });

  it("rejects an unknown event as EVENT_NOT_FOUND", async () => {
    const error = await problem(api.createBooking({ eventId: 99, ticketCount: 1 }));
    expect(error.status).toBe(404);
    expect(error.problem.code).toBe("EVENT_NOT_FOUND");
  });
});

describe("rate limit (5 bookings a minute, one more every 12 s)", () => {
  it("answers the 6th booking with 429 RATE_LIMITED and 12 seconds to wait", async () => {
    for (let i = 0; i < 5; i++) {
      await api.createBooking({ eventId: 1, ticketCount: 1 });
    }
    const error = await problem(api.createBooking({ eventId: 1, ticketCount: 1 }));

    expect(error.status).toBe(429);
    expect(error.problem.code).toBe("RATE_LIMITED");
    expect(error.retryAfterSeconds).toBe(12);
  });

  it("allows one more booking 12 seconds later", async () => {
    for (let i = 0; i < 5; i++) {
      await api.createBooking({ eventId: 1, ticketCount: 1 });
    }
    clock += 12_000;

    await expect(api.createBooking({ eventId: 1, ticketCount: 1 })).resolves.toMatchObject({ status: "PENDING" });
    await expect(problem(api.createBooking({ eventId: 1, ticketCount: 1 }))).resolves.toMatchObject({ status: 429 });
  });
});

describe("getBooking", () => {
  it("settles a booking as CONFIRMED and takes its seats", async () => {
    const booking = await api.createBooking({ eventId: 1, ticketCount: 2 });
    expect((await api.getEvent(1)).capacity).toBe(50);

    clock += SETTLE_MS;

    expect((await api.getBooking(booking.bookingId)).status).toBe("CONFIRMED");
    expect((await api.getEvent(1)).capacity).toBe(48);
  });

  it("stays PENDING until the settle time", async () => {
    const booking = await api.createBooking({ eventId: 1, ticketCount: 2 });
    clock += SETTLE_MS - 1;

    expect((await api.getBooking(booking.bookingId)).status).toBe("PENDING");
  });

  // Two bookings both passed the early check; the first takes the last seats, the second is sold out
  it("rejects a booking as SOLD_OUT when the last seats went to an earlier one", async () => {
    const first = await api.createBooking({ eventId: 2, ticketCount: 3 });
    clock += 10;
    const second = await api.createBooking({ eventId: 2, ticketCount: 2 });
    clock += SETTLE_MS;

    expect((await api.getBooking(first.bookingId)).status).toBe("CONFIRMED");
    const rejected = await api.getBooking(second.bookingId);
    expect(rejected.status).toBe("REJECTED");
    expect(rejected.reason).toBe("SOLD_OUT");
    expect((await api.getEvent(2)).capacity).toBe(0);
  });

  // A reload: the booking was saved, the page (and any timer) is gone; a new instance settles it
  it("settles after a reload from what was stored", async () => {
    const booking = await api.createBooking({ eventId: 1, ticketCount: 1 });
    clock += SETTLE_MS * 10;

    const reloaded = newApi();

    expect((await reloaded.getBooking(booking.bookingId)).status).toBe("CONFIRMED");
    expect((await reloaded.getEvent(1)).capacity).toBe(49);
  });

  it("answers an unknown id with 404 BOOKING_NOT_FOUND", async () => {
    const error = await problem(api.getBooking("6f1c2a3b-0000-4000-8000-000000000000"));
    expect(error.status).toBe(404);
    expect(error.problem.code).toBe("BOOKING_NOT_FOUND");
  });
});

describe("cancelBooking", () => {
  async function confirmed(ticketCount = 2) {
    const booking = await api.createBooking({ eventId: 1, ticketCount });
    clock += SETTLE_MS;
    await api.listBookings();
    return booking.bookingId;
  }

  it("is CANCELLING first, then CANCELLED with the seats back", async () => {
    const id = await confirmed();
    expect((await api.getEvent(1)).capacity).toBe(48);

    expect((await api.cancelBooking(id)).status).toBe("CANCELLING");
    expect((await api.getEvent(1)).capacity).toBe(48);
    clock += SETTLE_MS;

    expect((await api.getBooking(id)).status).toBe("CANCELLED");
    expect((await api.getEvent(1)).capacity).toBe(50);
  });

  it("returns the seats only once, however often it is asked", async () => {
    const id = await confirmed();
    await api.cancelBooking(id);
    await api.cancelBooking(id);
    clock += SETTLE_MS;
    expect((await api.cancelBooking(id)).status).toBe("CANCELLED");
    clock += SETTLE_MS;

    expect((await newApi().getEvent(1)).capacity).toBe(50);
  });

  it("answers with the same fields as the backend", async () => {
    const before = await api.createBooking({ eventId: 1, ticketCount: 1 });
    clock += SETTLE_MS;

    expect(Object.keys(await api.cancelBooking(before.bookingId)).sort()).toEqual(Object.keys(before).sort());
  });

  it("refuses a PENDING or REJECTED booking, and an unknown one", async () => {
    const first = await api.createBooking({ eventId: 2, ticketCount: 3 });
    const second = await api.createBooking({ eventId: 2, ticketCount: 1 });
    expect((await problem(api.cancelBooking(first.bookingId))).problem.code).toBe("BOOKING_NOT_CANCELLABLE");
    clock += SETTLE_MS;
    expect((await problem(api.cancelBooking(second.bookingId))).status).toBe(409);
    expect((await problem(api.cancelBooking("nope"))).problem.code).toBe("BOOKING_NOT_FOUND");
  });
});

describe("listBookings", () => {
  it("lists newest first and caps the page size at 50", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      ids.push((await api.createBooking({ eventId: 1, ticketCount: 1 })).bookingId);
      clock += 13_000;
    }

    const page = await api.listBookings(0, 500);

    expect(page.size).toBe(50);
    expect(page.totalItems).toBe(5);
    expect(page.totalPages).toBe(1);
    expect(page.items.map((b) => b.bookingId)).toEqual([...ids].reverse());
  });

  it("pages through the bookings", async () => {
    for (let i = 0; i < 3; i++) {
      await api.createBooking({ eventId: 1, ticketCount: 1 });
      clock += 13_000;
    }

    const second = await api.listBookings(1, 2);

    expect(second.items).toHaveLength(1);
    expect(second.totalPages).toBe(2);
  });
});

describe("events", () => {
  it("shows a past event on the same day next year", async () => {
    clock = Date.parse("2027-03-01T10:00:00Z");

    const events = await api.listEvents();

    expect(events.find((e) => e.eventId === 2)?.startsAt).toBe("2028-02-14T19:00:00");
    expect(events.find((e) => e.eventId === 1)?.startsAt).toBe("2027-06-12T19:30:00");
    expect((await api.getEvent(2)).startsAt).toBe("2028-02-14T19:00:00");
  });
});

describe("resetDemo", () => {
  it("forgets bookings and restores the seats", async () => {
    await api.createBooking({ eventId: 1, ticketCount: 2 });
    clock += SETTLE_MS;
    await api.listBookings();

    api.resetDemo?.();

    expect((await api.listBookings()).totalItems).toBe(0);
    expect((await api.getEvent(1)).capacity).toBe(50);
  });
});
