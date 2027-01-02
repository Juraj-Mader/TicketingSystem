"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SignInModal } from "@/components/booking/SignInModal";
import { useI18n } from "@/components/providers/I18nProvider";
import { dataMode, getApi } from "@/lib/api/client";
import type { BookingResponse, EventInventory } from "@/lib/api/types";
import { bookingErrorKey } from "@/lib/bookingErrors";
import { useDemoSession } from "@/lib/demoSession";
import { announceBookingsChanged, BOOKINGS_CHANGED } from "@/lib/useBookings";
import { useEvents } from "@/lib/useEvents";
import { fill, formatDate, formatInstant, formatPrice, formatTime } from "@/lib/format";

const PAGE_SIZE = 10;
const POLL_MS = 700;

const noSubscribe = () => () => {};
// false while the server-rendered HTML is showing, true once the browser has taken over
function useHydrated() {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}

export function MyTickets({ catalogue }: { catalogue: EventInventory[] }) {
  const { locale, m } = useI18n();
  const t = m.myTickets;
  const hydrated = useHydrated();
  const signedIn = useDemoSession();
  const events = useEvents(catalogue);
  const [askSignIn, setAskSignIn] = useState(false);
  const [pages, setPages] = useState(1);
  const [bookings, setBookings] = useState<BookingResponse[] | null>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [askReset, setAskReset] = useState(false);
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    try {
      const api = getApi();
      const loaded = await Promise.all(Array.from({ length: pages }, (_, page) => api.listBookings(page, PAGE_SIZE)));
      setBookings(loaded.flatMap((page) => page.items));
      setTotalItems(loaded[0]?.totalItems ?? 0);
      setError(null);
    } catch (e) {
      const key = bookingErrorKey(e);
      setError(key === "UNAUTHORIZED" ? m.booking.errors.UNAUTHORIZED : t.loadError);
    }
  }, [pages, m, t.loadError]);

  // Load when signed in, and again whenever bookings change (this tab or another)
  useEffect(() => {
    if (!signedIn) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the booking API
    void refresh();
    window.addEventListener(BOOKINGS_CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(BOOKINGS_CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [signedIn, refresh]);

  // Keep asking while any booking is still PENDING, then tell the rest of the house how it ended
  const anyPending = bookings?.some((b) => b.status === "PENDING") ?? false;
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !anyPending) announceBookingsChanged();
    wasPending.current = anyPending;
  }, [anyPending]);
  useEffect(() => {
    if (!signedIn || !anyPending) return;
    const id = window.setTimeout(() => void refresh(), POLL_MS);
    return () => window.clearTimeout(id);
  }, [signedIn, anyPending, bookings, refresh]);

  function reset() {
    getApi().resetDemo?.();
    setAskReset(false);
    setPages(1);
    setNotice(t.resetDone);
    announceBookingsChanged();
  }

  if (!hydrated) return null;

  if (!signedIn) {
    return (
      <>
        <h2 className="mt-5">{t.signInTitle}</h2>
        <p className="mt-2">{t.signInText}</p>
        <Button className="mt-5 w-full" onClick={() => setAskSignIn(true)}>
          {t.signInButton}
        </Button>
        <SignInModal open={askSignIn} onClose={() => setAskSignIn(false)} onSignedIn={() => setAskSignIn(false)} />
      </>
    );
  }

  if (error) {
    return (
      <div role="alert" className="mt-4">
        <p className="text-stamp-deep">{error}</p>
        <Button variant="secondary" size="sm" className="mt-4" onClick={() => void refresh()}>
          {t.retry}
        </Button>
      </div>
    );
  }

  const byId = new Map(events.map((e) => [e.eventId, e]));
  const textButton = "cursor-pointer font-medium text-forest underline underline-offset-4";

  return (
    <>
      {bookings?.length === 0 ? (
        <>
          <h2 className="mt-5">{t.emptyTitle}</h2>
          <p className="mt-2">{t.emptyText}</p>
          <Button href={`/${locale}/events`} className="mt-5 w-full">
            {t.browse}
          </Button>
        </>
      ) : (
        <p className="mb-4 mt-2">{m.house.hooks}</p>
      )}
      <ul>
        {bookings?.map((booking) => (
          <BookingRow key={booking.bookingId} booking={booking} event={byId.get(booking.eventId)} />
        ))}
      </ul>
      {bookings && bookings.length < totalItems && (
        <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={() => setPages((p) => p + 1)}>
          {t.loadMore}
        </Button>
      )}
      {dataMode === "mock" && (bookings?.length ?? 0) > 0 && (
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {askReset ? (
            <>
              <p className="w-full">{t.resetConfirm}</p>
              <button type="button" onClick={reset} className={`${textButton} text-stamp-deep`}>
                {t.resetYes}
              </button>
              <button type="button" onClick={() => setAskReset(false)} className={textButton}>
                {t.resetNo}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => (setAskReset(true), setNotice(""))} className={textButton}>
              {t.reset}
            </button>
          )}
        </div>
      )}
      <p role="status" className="mt-3 text-sm text-forest empty:hidden">
        {notice}
      </p>
    </>
  );
}

function BookingRow({ booking, event }: { booking: BookingResponse; event?: EventInventory }) {
  const { locale, m } = useI18n();
  const t = m.myTickets;
  const rejected = booking.status === "REJECTED";
  const title = event?.event ?? fill(t.unknownEvent, { id: booking.eventId });
  const status = rejected ? m.booking.rejected[booking.reason ?? "INVALID_REQUEST"] : booking.status === "PENDING" ? m.booking.pending : t.confirmed;

  return (
    <li className="grid grid-cols-[4.75rem_minmax(0,1fr)] border-t-2 border-dashed border-tear px-1 py-3 leading-snug">
      <span className="font-mono text-[0.78rem] font-bold leading-[1.75] text-stamp-deep">
        {event && formatDate(event.startsAt, locale, { day: "numeric", month: "short" })}
      </span>
      <div className="min-w-0">
        {event ? (
          <Link href={`/${locale}/events/${event.eventId}`} className={`font-semibold underline-offset-4 hover:underline ${rejected ? "text-muted line-through" : ""}`}>
            {title}
          </Link>
        ) : (
          <p className="font-semibold">{title}</p>
        )}
        {event && (
          <p className="text-[0.92rem] text-muted">
            {event.venue.name}, {event.venue.city}, {formatTime(event.startsAt, locale)}
          </p>
        )}
        <p className="mt-1 text-[0.92rem]">
          {fill(t.tickets, { n: booking.ticketCount })}, {formatPrice(booking.totalPrice, locale)}
        </p>
        <p role="status" className={`mt-1 flex items-start gap-1.5 text-[0.92rem] font-medium ${rejected ? "text-stamp-deep" : "text-forest"}`}>
          {booking.status === "PENDING" && <LoaderCircle aria-hidden className="mt-0.5 size-4 shrink-0 animate-spin" />}
          {status}
        </p>
        <p className="mt-1 text-sm text-muted">{fill(t.bookedAt, { date: formatInstant(booking.createdAt, locale) })}</p>
      </div>
    </li>
  );
}
