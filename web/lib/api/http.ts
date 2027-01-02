import {
  ApiError,
  type BookingPage,
  type BookingRequest,
  type BookingResponse,
  type EventInventory,
  type ProblemDetail,
  type TicketingApi,
} from "./types";

// Live mode: the same calls against the Java system's gateway.
// The catalogue is public; bookings need a customer's Keycloak access token (getToken).
export interface HttpApiOptions {
  baseUrl: string;
  fetch?: typeof fetch;
  getToken?: () => Promise<string | null>;
}

export function createHttpApi({ baseUrl, fetch: fetchImpl = fetch, getToken }: HttpApiOptions): TicketingApi {
  const root = baseUrl.replace(/\/+$/, "");

  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (init.body) {
      headers.set("Content-Type", "application/json");
    }
    const token = getToken ? await getToken() : null;
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    let response: Response;
    try {
      response = await fetchImpl(root + path, { ...init, headers });
    } catch {
      throw new ApiError({ title: "Service unavailable", status: 503, detail: "The ticketing system could not be reached." });
    }

    if (!response.ok) {
      let problem: ProblemDetail = { title: response.statusText || "Request failed", status: response.status };
      try {
        problem = { ...problem, ...((await response.json()) as Partial<ProblemDetail>), status: response.status };
      } catch {
        // no JSON body (some 401/403s): keep the status line
      }
      const retryAfter = Number.parseInt(response.headers.get("Retry-After") ?? "", 10);
      throw new ApiError(problem, Number.isFinite(retryAfter) ? retryAfter : undefined);
    }
    return (await response.json()) as T;
  }

  return {
    listEvents: () => call<EventInventory[]>("/api/v1/inventory/events"),
    getEvent: (eventId) => call<EventInventory>(`/api/v1/inventory/event/${encodeURIComponent(eventId)}`),
    createBooking: (request: BookingRequest) =>
      call<BookingResponse>("/api/v1/booking", { method: "POST", body: JSON.stringify(request) }),
    getBooking: (bookingId) => call<BookingResponse>(`/api/v1/booking/${encodeURIComponent(bookingId)}`),
    cancelBooking: (bookingId) =>
      call<BookingResponse>(`/api/v1/booking/${encodeURIComponent(bookingId)}/cancellation`, { method: "POST" }),
    listBookings: (page = 0, size = 20) =>
      call<BookingPage>(`/api/v1/booking?page=${encodeURIComponent(page)}&size=${encodeURIComponent(size)}`),
  };
}
