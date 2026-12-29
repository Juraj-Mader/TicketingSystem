import { describe, expect, it } from "vitest";
import { fill, formatPrice, formatTime, formatInstant } from "./format";

describe("format", () => {
  it("keeps the venue's time whatever the visitor's time zone", () => {
    expect(formatTime("2027-06-12T19:30:00", "sk")).toBe("19:30");
    expect(formatTime("2027-06-12T19:30:00", "en")).toBe("19:30");
  });

  it("formats EUR per language", () => {
    expect(formatPrice(99.99, "en")).toBe("€99.99");
    expect(formatPrice(99.99, "sk").replace(/\s/g, " ")).toBe("99,99 €");
  });

  it("fills named values and leaves unknown ones", () => {
    expect(fill("{n} of {total}", { n: 3 })).toBe("3 of {total}");
  });
});

describe("formatInstant", () => {
  it("shows a booking time in the visitor's own time zone", () => {
    const text = formatInstant("2026-12-28T20:15:03.123Z", "en", "Europe/Bratislava");
    expect(text).toContain("21:15");
    expect(text).toContain("28");
  });
});
