import { describe, expect, it } from "vitest";
import { filterEvents, parseFilters, toQuery } from "./filters";
import { events } from "@/content/catalogue";

describe("event filters", () => {
  it("reads category, city and dates from the URL and ignores junk", () => {
    const f = parseFilters(new URLSearchParams("category=SPORT&city=Brno&from=2027-03-01&to=nope"));
    expect(f).toEqual({ category: "SPORT", city: "Brno", from: "2027-03-01", to: undefined });
    expect(parseFilters(new URLSearchParams("category=OPERA")).category).toBeUndefined();
  });

  it("filters by category and city", () => {
    const result = filterEvents(events, { category: "SPORT", city: "Brno" });
    expect(result.map((e) => e.event)).toEqual(["Brno Basket Finals Night"]);
  });

  it("keeps events from the start of 'from' to the end of 'to', sorted by date", () => {
    const result = filterEvents(events, { from: "2027-02-14", to: "2027-02-27" });
    expect(result.map((e) => e.eventId)).toEqual([4, 3]);
  });

  it("writes only the filters that are set", () => {
    expect(toQuery({ category: "THEATRE" })).toBe("category=THEATRE");
    expect(toQuery({})).toBe("");
  });
});
