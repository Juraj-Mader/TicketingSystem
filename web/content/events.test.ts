import { describe, expect, it } from "vitest";
import { events } from "./catalogue";
import { eventContent, toEventView } from "./events";
import { locales } from "@/lib/i18n";

describe("event content", () => {
  it("has a description and a programme for every event in every language", () => {
    for (const event of events) {
      for (const locale of locales) {
        const content = eventContent(event.eventId, locale);
        expect(content.description.length, `${event.event} ${locale}`).toBeGreaterThan(40);
        expect(content.programme.length, `${event.event} ${locale}`).toBeGreaterThan(0);
      }
    }
  });

  it("joins the backend's event with the site's content", () => {
    const view = toEventView(events[0], "sk");
    expect(view.eventId).toBe(1);
    expect(view.event).toBe("Northbound Echoes");
    expect(view.content.description).toMatch(/\p{L}/u);
  });
});
