import { stripLocale } from "./i18n";

// The site is one theatre, cut open. Every page is a room in it; the home page is the whole house.
export const rooms = ["hall", "events", "mine", "venues", "help", "built", "foyer"] as const;
export type Room = (typeof rooms)[number];

const paths: Record<string, Room> = {
  "/events": "events",
  "/my-tickets": "mine",
  "/venues": "venues",
  "/help": "help",
  "/under-the-hood": "built",
  "/privacy": "foyer",
  "/cookies": "foyer",
  "/terms": "foyer",
};

// Where an address leads. An address that doesn't exist is the hall without a show: the curtain stays closed.
export function placeOf(pathname: string, showIds: number[]): { room: Room | null; show: number | null } {
  const path = stripLocale(pathname).replace(/(.)\/$/, "$1");
  if (path === "/") return { room: null, show: null };
  if (paths[path]) return { room: paths[path], show: null };
  const id = Number(/^\/events\/(\d+)$/.exec(path)?.[1]);
  return { room: "hall", show: showIds.includes(id) ? id : null };
}

export function roomPath(room: Room, show: number): string {
  if (room === "hall") return `/events/${show}`;
  return Object.keys(paths).find((path) => paths[path] === room) ?? "/";
}

// The show before or after this one, going round at the ends
export function neighbour(showIds: number[], show: number | null, by: 1 | -1): number {
  const at = show === null ? -1 : showIds.indexOf(show);
  if (at < 0) return showIds[0];
  return showIds[(at + by + showIds.length) % showIds.length];
}
