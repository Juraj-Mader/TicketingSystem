// Mirrors the Java backend's DTOs exactly (inventory, booking and the gateway's errors)

export type EventCategory = "CONCERT" | "SPORT" | "THEATRE" | "FESTIVAL";
export const eventCategories: EventCategory[] = ["CONCERT", "SPORT", "THEATRE", "FESTIVAL"];

// inventory: Venue
export interface Venue {
  id: number;
  name: string;
  address: string;
  city: string;
  country: string; // "SK" | "CZ"
  totalCapacity: number;
}

// inventory: EventInventoryResponse. `capacity` is the number of tickets still left.
export interface EventInventory {
  eventId: number;
  event: string;
  category: EventCategory;
  startsAt: string; // local date-time without zone, e.g. "2027-06-12T19:30:00"
  capacity: number;
  venue: Venue;
  ticketPrice: number;
}

// booking: BookingRequest (1 to 10 tickets)
export interface BookingRequest {
  eventId: number;
  ticketCount: number;
}

// PENDING and CANCELLING are on their way to a final status
export type BookingStatus = "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLING" | "CANCELLED";
export type RejectReason = "SOLD_OUT" | "EVENT_NOT_FOUND" | "INVALID_REQUEST";

// booking: BookingResponse (202 on POST, then GET /api/v1/booking/{id})
export interface BookingResponse {
  bookingId: string;
  status: BookingStatus;
  reason: RejectReason | null;
  eventId: number;
  ticketCount: number;
  totalPrice: number;
  createdAt: string;
}

// booking: BookingPage (GET /api/v1/booking?page&size, newest first)
export interface BookingPage {
  items: BookingResponse[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export type ErrorCode =
  | "VALIDATION_FAILED"
  | "EVENT_NOT_FOUND"
  | "VENUE_NOT_FOUND"
  | "CUSTOMER_NOT_FOUND"
  | "BOOKING_NOT_FOUND"
  | "NOT_ENOUGH_TICKETS"
  | "CAPACITY_CONFLICT"
  | "BOOKING_NOT_CANCELLABLE"
  | "EVENT_STARTED"
  | "INVENTORY_UNAVAILABLE"
  | "RATE_LIMITED";

// Spring's ProblemDetail with the services' stable `code`
export interface ProblemDetail {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  code?: ErrorCode;
}

export const MAX_TICKETS_PER_BOOKING = 10;

export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDetail;
  readonly retryAfterSeconds?: number;

  constructor(problem: ProblemDetail, retryAfterSeconds?: number) {
    super(problem.detail ?? problem.title);
    this.name = "ApiError";
    this.status = problem.status;
    this.problem = problem;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

// What the website needs from the backend; mock (browser) and live (gateway) implement it
export interface TicketingApi {
  listEvents(): Promise<EventInventory[]>;
  getEvent(eventId: number): Promise<EventInventory>;
  createBooking(request: BookingRequest): Promise<BookingResponse>;
  getBooking(bookingId: string): Promise<BookingResponse>;
  listBookings(page?: number, size?: number): Promise<BookingPage>;
  // Only a confirmed booking, and only until its event starts. Answers CANCELLING; CANCELLED comes later.
  cancelBooking(bookingId: string): Promise<BookingResponse>;
  // Mock only: forget this browser's demo bookings
  resetDemo?(): void;
}
