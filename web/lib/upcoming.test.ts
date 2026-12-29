import { describe, expect, it } from "vitest";
import { rollForward } from "./upcoming";

const at = (iso: string) => Date.parse(iso);

describe("rollForward", () => {
  it("keeps an event that is still ahead as it is", () => {
    const [e] = rollForward([{ startsAt: "2027-06-12T19:30:00" }], at("2027-01-10T10:00:00Z"));
    expect(e.startsAt).toBe("2027-06-12T19:30:00");
  });

  it("moves a past event to the same day and time next year", () => {
    const [e] = rollForward([{ startsAt: "2027-01-23T17:00:00" }], at("2027-02-01T10:00:00Z"));
    expect(e.startsAt).toBe("2028-01-23T17:00:00");
  });

  it("moves an event by as many years as it takes", () => {
    const [e] = rollForward([{ startsAt: "2027-01-23T17:00:00" }], at("2030-03-01T00:00:00Z"));
    expect(e.startsAt).toBe("2031-01-23T17:00:00");
  });

  it("treats an event starting right now as past", () => {
    const [e] = rollForward([{ startsAt: "2027-01-23T17:00:00" }], at("2027-01-23T17:00:00Z"));
    expect(e.startsAt).toBe("2028-01-23T17:00:00");
  });

  it("moves 29 February to 28 February in a year without it", () => {
    const [e] = rollForward([{ startsAt: "2028-02-29T20:00:00" }], at("2028-03-01T00:00:00Z"));
    expect(e.startsAt).toBe("2029-02-28T20:00:00");
  });

  it("keeps every other field and does not change the input", () => {
    const input = [{ eventId: 2, startsAt: "2027-01-23T17:00:00" }];
    const [e] = rollForward(input, at("2027-02-01T00:00:00Z"));
    expect(e).toEqual({ eventId: 2, startsAt: "2028-01-23T17:00:00" });
    expect(input[0].startsAt).toBe("2027-01-23T17:00:00");
  });
});
