"use client";

import { demoCatalogue } from "@/content/catalogue";
import { createHttpApi } from "./http";
import { createMockApi } from "./mock";
import type { TicketingApi } from "./types";

// NEXT_PUBLIC_DATA_MODE=mock (default): sample data in this browser's localStorage, no backend needed.
// NEXT_PUBLIC_DATA_MODE=live: the gateway at NEXT_PUBLIC_API_BASE_URL. The catalogue works without
// signing in; bookings need a Keycloak sign-in, which the site does not have yet (see web/README.md).
export const dataMode: "mock" | "live" = process.env.NEXT_PUBLIC_DATA_MODE === "live" ? "live" : "mock";

let instance: TicketingApi | null = null;

// A Storage that keeps nothing, for when localStorage is blocked (private mode, disabled cookies)
const memory = new Map<string, string>();
const memoryStorage: Storage = {
  get length() {
    return memory.size;
  },
  clear: () => memory.clear(),
  getItem: (key) => memory.get(key) ?? null,
  key: (index) => [...memory.keys()][index] ?? null,
  removeItem: (key) => void memory.delete(key),
  setItem: (key, value) => void memory.set(key, value),
};

function browserStorage(): Storage {
  try {
    const probe = "__perfora_probe__";
    window.localStorage.setItem(probe, probe);
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return memoryStorage;
  }
}

export function getApi(): TicketingApi {
  if (!instance) {
    instance =
      dataMode === "live"
        ? createHttpApi({ baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8090" })
        : createMockApi({ storage: browserStorage(), catalogue: demoCatalogue });
  }
  return instance;
}
