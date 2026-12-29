import { ApiError } from "./api/types";

export type BookingErrorKey =
  | "VALIDATION_FAILED"
  | "NOT_ENOUGH_TICKETS"
  | "EVENT_NOT_FOUND"
  | "BOOKING_NOT_FOUND"
  | "RATE_LIMITED"
  | "INVENTORY_UNAVAILABLE"
  | "UNAUTHORIZED"
  | "generic";

const known = new Set<string>(["VALIDATION_FAILED", "NOT_ENOUGH_TICKETS", "EVENT_NOT_FOUND", "BOOKING_NOT_FOUND", "RATE_LIMITED", "INVENTORY_UNAVAILABLE"]);

// Which friendly message to show for a failed booking call
export function bookingErrorKey(error: unknown): BookingErrorKey {
  if (!(error instanceof ApiError)) return "generic";
  if (error.problem.code && known.has(error.problem.code)) return error.problem.code as BookingErrorKey;
  if (error.status === 401 || error.status === 403) return "UNAUTHORIZED";
  if (error.status === 429) return "RATE_LIMITED";
  if (error.status >= 500) return "INVENTORY_UNAVAILABLE";
  return "generic";
}
