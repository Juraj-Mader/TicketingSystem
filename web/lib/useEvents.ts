"use client";

import { useEffect, useState } from "react";
import { getApi } from "./api/client";
import type { EventInventory } from "./api/types";
import { BOOKINGS_CHANGED } from "./useBookingCount";

// Starts with the prerendered catalogue, then shows this visitor's live numbers (tickets left change as
// they book in sample-data mode, or come from the gateway in live mode)
export function useEvents(initial: EventInventory[]): EventInventory[] {
  const [events, setEvents] = useState(initial);
  useEffect(() => {
    let alive = true;
    const load = () => {
      getApi()
        .listEvents()
        .then((list) => alive && setEvents(list))
        .catch(() => {
          // keep what is shown
        });
    };
    load();
    window.addEventListener(BOOKINGS_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(BOOKINGS_CHANGED, load);
    };
  }, []);
  return events;
}
