import { describe, expect, it } from "vitest";
import { bookingErrorKey } from "./bookingErrors";
import { ApiError } from "./api/types";

describe("bookingErrorKey", () => {
  it("uses the backend's error code when the site knows it", () => {
    expect(bookingErrorKey(new ApiError({ title: "x", status: 409, code: "NOT_ENOUGH_TICKETS" }))).toBe("NOT_ENOUGH_TICKETS");
    expect(bookingErrorKey(new ApiError({ title: "x", status: 429, code: "RATE_LIMITED" }, 12))).toBe("RATE_LIMITED");
  });

  it("treats 401 and 403 as a missing sign-in", () => {
    expect(bookingErrorKey(new ApiError({ title: "Unauthorized", status: 401 }))).toBe("UNAUTHORIZED");
    expect(bookingErrorKey(new ApiError({ title: "Forbidden", status: 403 }))).toBe("UNAUTHORIZED");
  });

  it("treats an unreachable or failing backend as unavailable", () => {
    expect(bookingErrorKey(new ApiError({ title: "Service unavailable", status: 503 }))).toBe("INVENTORY_UNAVAILABLE");
  });

  it("falls back to a generic message for anything else", () => {
    expect(bookingErrorKey(new Error("boom"))).toBe("generic");
    expect(bookingErrorKey(new ApiError({ title: "x", status: 409, code: "CAPACITY_CONFLICT" }))).toBe("generic");
  });
});
