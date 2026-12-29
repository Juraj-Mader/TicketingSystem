import { describe, expect, it } from "vitest";
import { createHttpApi } from "./http";
import { ApiError } from "./types";

type Call = { url: string; init?: RequestInit };

// A fetch that records the request and answers with the given response
function fakeFetch(response: Response, calls: Call[] = []): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return response;
  }) as typeof fetch;
}

function json(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": status >= 400 ? "application/problem+json" : "application/json", ...headers },
  });
}

describe("createHttpApi", () => {
  it("posts a booking to the gateway with the token and returns the 202 body", async () => {
    const calls: Call[] = [];
    const body = {
      bookingId: "6f1c2a3b-0000-4000-8000-000000000000",
      status: "PENDING",
      reason: null,
      eventId: 1,
      ticketCount: 2,
      totalPrice: 199.98,
      createdAt: "2027-01-10T10:00:00Z",
    };
    const api = createHttpApi({
      baseUrl: "https://gateway.test/",
      fetch: fakeFetch(json(202, body), calls),
      getToken: async () => "abc",
    });

    const booking = await api.createBooking({ eventId: 1, ticketCount: 2 });

    expect(booking).toEqual(body);
    expect(calls[0].url).toBe("https://gateway.test/api/v1/booking");
    expect(calls[0].init?.method).toBe("POST");
    expect(new Headers(calls[0].init?.headers).get("Authorization")).toBe("Bearer abc");
    expect(calls[0].init?.body).toBe(JSON.stringify({ eventId: 1, ticketCount: 2 }));
  });

  it("turns a ProblemDetail into an ApiError with its code", async () => {
    const api = createHttpApi({
      baseUrl: "https://gateway.test",
      fetch: fakeFetch(json(409, { title: "Not enough tickets", status: 409, code: "NOT_ENOUGH_TICKETS" })),
    });

    const error = await api.createBooking({ eventId: 1, ticketCount: 2 }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(409);
    expect((error as ApiError).problem.code).toBe("NOT_ENOUGH_TICKETS");
  });

  it("reads Retry-After on a 429", async () => {
    const api = createHttpApi({
      baseUrl: "https://gateway.test",
      fetch: fakeFetch(
        json(429, { title: "Too Many Requests", status: 429, code: "RATE_LIMITED" }, { "Retry-After": "7" }),
      ),
    });

    const error = (await api.createBooking({ eventId: 1, ticketCount: 1 }).catch((e: unknown) => e)) as ApiError;

    expect(error.problem.code).toBe("RATE_LIMITED");
    expect(error.retryAfterSeconds).toBe(7);
  });

  it("asks for the right page of bookings", async () => {
    const calls: Call[] = [];
    const api = createHttpApi({
      baseUrl: "https://gateway.test",
      fetch: fakeFetch(json(200, { items: [], page: 2, size: 10, totalItems: 0, totalPages: 0 }), calls),
    });

    await api.listBookings(2, 10);

    expect(calls[0].url).toBe("https://gateway.test/api/v1/booking?page=2&size=10");
  });

  it("reports an unreachable gateway as a 503 ApiError", async () => {
    const api = createHttpApi({
      baseUrl: "https://gateway.test",
      fetch: (async () => {
        throw new TypeError("fetch failed");
      }) as typeof fetch,
    });

    const error = (await api.listEvents().catch((e: unknown) => e)) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(503);
  });
});
