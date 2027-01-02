"use client";

import { useEffect, useState } from "react";
import { getApi } from "./api/client";
import type { BookingResponse } from "./api/types";
import { useDemoSession } from "./demoSession";

export const BOOKINGS_CHANGED = "perfora:bookings-changed";
// There are six hooks on the board in the My tickets room
const HOOKS = 6;

// Tells everything that shows bookings or free seats that they changed in this tab
export function announceBookingsChanged() {
  window.dispatchEvent(new Event(BOOKINGS_CHANGED));
}

// The visitor's newest bookings for the hooks, without rejected and cancelled ones. Empty when signed out or unknown.
export function useHungBookings(): BookingResponse[] {
  const signedIn = useDemoSession();
  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    const refresh = () => {
      getApi()
        .listBookings(0, 2 * HOOKS)
        .then((page) => alive && setBookings(page.items.filter((b) => b.status !== "REJECTED" && b.status !== "CANCELLED").slice(0, HOOKS)))
        .catch(() => alive && setBookings([]));
    };
    refresh();
    window.addEventListener(BOOKINGS_CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      alive = false;
      window.removeEventListener(BOOKINGS_CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [signedIn]);
  return signedIn ? bookings : [];
}
