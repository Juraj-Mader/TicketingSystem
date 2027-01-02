import {
  ApiError,
  MAX_TICKETS_PER_BOOKING,
  type BookingPage,
  type BookingRequest,
  type BookingResponse,
  type EventInventory,
  type ProblemDetail,
  type TicketingApi,
} from "./types";
import { rollForward } from "../upcoming";

// Sample-data mode: behaves like the gateway + booking + order + inventory, in the browser.
// - POST answers like the 202: PENDING, then the booking settles on a later read, the way the real one
//   does once order-service has reserved the tickets (here: SETTLE_MS after it was created).
// - The same rules: 1 to 10 tickets, an early "not enough tickets" check, the gateway's 5 bookings a
//   minute (a bucket of 5 that refills one every 12 s), and SOLD_OUT if the seats went to an earlier booking.
// - A cancelled booking is CANCELLING first and gives its seats back SETTLE_MS later. "The event has already
//   started" can't happen here, because past events move on a year (lib/upcoming.ts).
// - Settling is computed from the clock on every call, so a reload or a closed tab loses nothing.

export const SETTLE_MS = 1_500;
export const STORAGE_KEY = "perfora_demo_v1";

const BUCKET_SIZE = 5;
const REFILL_MS = 12_000; // one booking every 12 s = 5 a minute
const MAX_PAGE_SIZE = 50;

// What is stored: the booking, and when its cancellation was asked for
interface StoredBooking extends BookingResponse {
  cancelledAt?: number;
}

interface DemoState {
  version: 1;
  left: Record<number, number>; // tickets left per event id
  bookings: StoredBooking[];
  bucket: { tokens: number; updatedAt: number };
}

export interface MockApiOptions {
  storage: Storage;
  now?: () => number;
  catalogue: EventInventory[];
}

function problem(status: number, title: string, code: ProblemDetail["code"], detail?: string): ProblemDetail {
  return { type: "about:blank", title, status, code, detail };
}

// A stored booking the way the API answers it
function answer(stored: StoredBooking): BookingResponse {
  const booking = { ...stored };
  delete booking.cancelledAt;
  return booking;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function uuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback for very old browsers: RFC 4122 version 4 from Math.random
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function createMockApi({ storage, now = Date.now, catalogue }: MockApiOptions): TicketingApi {
  const freshState = (): DemoState => ({
    version: 1,
    left: Object.fromEntries(catalogue.map((e) => [e.eventId, e.capacity])),
    bookings: [],
    bucket: { tokens: BUCKET_SIZE, updatedAt: now() },
  });

  const load = (): DemoState => {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (raw) {
        const state = JSON.parse(raw) as DemoState;
        if (state.version === 1 && state.left && Array.isArray(state.bookings) && state.bucket) {
          return state;
        }
      }
    } catch {
      // unreadable demo data: start over
    }
    return freshState();
  };

  const save = (state: DemoState) => {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full or blocked: the demo still works for this page view
    }
  };

  // Settles every PENDING or CANCELLING booking whose time has come, oldest first (like order-service's partition)
  const settle = (state: DemoState): boolean => {
    const time = now();
    let changed = false;
    const due = state.bookings
      .filter((b) => b.status === "PENDING" && Date.parse(b.createdAt) + SETTLE_MS <= time)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    for (const booking of due) {
      const left = state.left[booking.eventId];
      if (left === undefined) {
        booking.status = "REJECTED";
        booking.reason = "EVENT_NOT_FOUND";
      } else if (left >= booking.ticketCount) {
        state.left[booking.eventId] = left - booking.ticketCount;
        booking.status = "CONFIRMED";
      } else {
        booking.status = "REJECTED";
        booking.reason = "SOLD_OUT";
      }
      changed = true;
    }
    for (const booking of state.bookings) {
      if (booking.status === "CANCELLING" && (booking.cancelledAt ?? 0) + SETTLE_MS <= time) {
        booking.status = "CANCELLED";
        state.left[booking.eventId] += booking.ticketCount;
        changed = true;
      }
    }
    return changed;
  };

  // Loads, settles what is due and saves if anything changed
  const current = (): DemoState => {
    const state = load();
    if (settle(state)) {
      save(state);
    }
    return state;
  };

  // Tickets left from this visitor's demo state; a date that has passed moves on a year (lib/upcoming.ts)
  const eventView = (state: DemoState, event: EventInventory): EventInventory => ({
    ...rollForward([event], now())[0],
    capacity: state.left[event.eventId] ?? event.capacity,
  });

  const findEvent = (eventId: number) => catalogue.find((e) => e.eventId === eventId);

  const findBooking = (state: DemoState, bookingId: string): StoredBooking => {
    const booking = state.bookings.find((b) => b.bookingId === bookingId);
    if (!booking) {
      throw new ApiError(problem(404, "Booking not found", "BOOKING_NOT_FOUND", `Booking not found: ${bookingId}`));
    }
    return booking;
  };

  // The gateway's bucket: refills gradually, one token every 12 s, at most 5
  const takeToken = (state: DemoState): number | null => {
    const time = now();
    const refilled = Math.floor((time - state.bucket.updatedAt) / REFILL_MS);
    if (refilled > 0) {
      state.bucket.tokens = Math.min(BUCKET_SIZE, state.bucket.tokens + refilled);
      state.bucket.updatedAt = state.bucket.tokens === BUCKET_SIZE ? time : state.bucket.updatedAt + refilled * REFILL_MS;
    }
    if (state.bucket.tokens > 0) {
      if (state.bucket.tokens === BUCKET_SIZE) {
        state.bucket.updatedAt = time; // a full bucket starts refilling from its first use
      }
      state.bucket.tokens -= 1;
      return null;
    }
    const waitMs = state.bucket.updatedAt + REFILL_MS - time;
    return Math.max(1, Math.ceil(waitMs / 1000));
  };

  return {
    async listEvents() {
      const state = current();
      return catalogue.map((event) => eventView(state, event));
    },

    async getEvent(eventId) {
      const state = current();
      const event = findEvent(eventId);
      if (!event) {
        throw new ApiError(problem(404, "Event not found", "EVENT_NOT_FOUND", `Event not found: ${eventId}`));
      }
      return eventView(state, event);
    },

    async createBooking(request: BookingRequest) {
      const state = current();

      // The gateway counts every booking request it lets through, also ones the service then rejects
      const retryAfter = takeToken(state);
      if (retryAfter !== null) {
        save(state);
        throw new ApiError(
          problem(429, "Too Many Requests", "RATE_LIMITED", "Too many booking requests. Try again later."),
          retryAfter,
        );
      }
      save(state);

      const { eventId, ticketCount } = request;
      if (
        !Number.isInteger(eventId) ||
        eventId <= 0 ||
        !Number.isInteger(ticketCount) ||
        ticketCount <= 0 ||
        ticketCount > MAX_TICKETS_PER_BOOKING
      ) {
        throw new ApiError(
          problem(400, "Validation failed", "VALIDATION_FAILED", `ticketCount must be between 1 and ${MAX_TICKETS_PER_BOOKING}`),
        );
      }
      const event = findEvent(eventId);
      if (!event) {
        throw new ApiError(problem(404, "Event not found", "EVENT_NOT_FOUND", `Event not found: ${eventId}`));
      }
      // The early check booking-service makes against inventory: a quick "no", not a promise
      if ((state.left[eventId] ?? 0) < ticketCount) {
        throw new ApiError(
          problem(409, "Not enough tickets", "NOT_ENOUGH_TICKETS", `Not enough tickets left for event ${eventId}`),
        );
      }

      const booking: BookingResponse = {
        bookingId: uuid(),
        status: "PENDING",
        reason: null,
        eventId,
        ticketCount,
        totalPrice: round2(event.ticketPrice * ticketCount),
        createdAt: new Date(now()).toISOString(),
      };
      state.bookings.push(booking);
      save(state);
      return { ...booking };
    },

    async getBooking(bookingId) {
      const state = current();
      return answer(findBooking(state, bookingId));
    },

    async cancelBooking(bookingId) {
      const state = current();
      const booking = findBooking(state, bookingId);
      if (booking.status === "PENDING" || booking.status === "REJECTED") {
        throw new ApiError(
          problem(409, "Booking can't be cancelled", "BOOKING_NOT_CANCELLABLE", `Booking ${bookingId} is ${booking.status}`),
        );
      }
      // Asking again changes nothing
      if (booking.status === "CONFIRMED") {
        booking.status = "CANCELLING";
        booking.cancelledAt = now();
        save(state);
      }
      return answer(booking);
    },

    async listBookings(page = 0, size = 20) {
      const state = current();
      const pageSize = Math.min(Math.max(Math.trunc(size) || 1, 1), MAX_PAGE_SIZE);
      const pageNumber = Math.max(Math.trunc(page) || 0, 0);
      const sorted = [...state.bookings].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      const result: BookingPage = {
        items: sorted.slice(pageNumber * pageSize, (pageNumber + 1) * pageSize).map(answer),
        page: pageNumber,
        size: pageSize,
        totalItems: sorted.length,
        totalPages: Math.ceil(sorted.length / pageSize),
      };
      return result;
    },

    resetDemo() {
      save(freshState());
    },
  };
}
