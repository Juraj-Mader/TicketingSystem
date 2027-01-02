import { describe, expect, it } from "vitest";
import { neighbour, placeOf, roomPath, rooms } from "./house";

const shows = [2, 10, 4];

describe("which room an address belongs to", () => {
  it.each([
    ["/en", { room: null, show: null }],
    ["/sk/events", { room: "events", show: null }],
    ["/cs/events/10", { room: "hall", show: 10 }],
    ["/en/my-tickets", { room: "mine", show: null }],
    ["/en/venues", { room: "venues", show: null }],
    ["/en/help", { room: "help", show: null }],
    ["/en/under-the-hood", { room: "built", show: null }],
    ["/en/privacy", { room: "foyer", show: null }],
    ["/en/cookies", { room: "foyer", show: null }],
    ["/en/terms", { room: "foyer", show: null }],
  ])("%s", (path, place) => {
    expect(placeOf(path, shows)).toEqual(place);
  });

  it.each(["/en/nothing-here", "/en/events/999", "/en/events/10/more", "/en/events/abc"])("%s leads to the stage with its curtain closed", (path) => {
    expect(placeOf(path, shows)).toEqual({ room: "hall", show: null });
  });

  it("every room's own address leads back to it", () => {
    for (const room of rooms) expect(placeOf(`/en${roomPath(room, 4)}`, shows).room).toBe(room);
  });
});

describe("switching shows", () => {
  it("goes round in both directions", () => {
    expect(neighbour(shows, 2, 1)).toBe(10);
    expect(neighbour(shows, 4, 1)).toBe(2);
    expect(neighbour(shows, 2, -1)).toBe(4);
  });

  it("starts at the first show when none is on", () => {
    expect(neighbour(shows, null, 1)).toBe(2);
  });
});
