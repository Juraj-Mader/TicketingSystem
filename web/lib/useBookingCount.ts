"use client";

import { useEffect, useState } from "react";
import { getApi } from "./api/client";

export const BOOKINGS_CHANGED = "perfora:bookings-changed";

// Tells the header badge (and anything else listening) that bookings changed in this tab
export function announceBookingsChanged() {
  window.dispatchEvent(new Event(BOOKINGS_CHANGED));
}

// How many bookings this visitor has; 0 when unknown (live mode without sign-in)
export function useBookingCount(): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      getApi()
        .listBookings(0, 1)
        .then((page) => alive && setCount(page.totalItems))
        .catch(() => alive && setCount(0));
    };
    refresh();
    window.addEventListener(BOOKINGS_CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      alive = false;
      window.removeEventListener(BOOKINGS_CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return count;
}
