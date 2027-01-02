"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SignInModal } from "@/components/booking/SignInModal";
import { useI18n } from "@/components/providers/I18nProvider";
import { dataMode, getApi } from "@/lib/api/client";
import { ApiError, type BookingResponse, type EventInventory } from "@/lib/api/types";
import { bookingErrorKey } from "@/lib/bookingErrors";
import { useDemoSession } from "@/lib/demoSession";
import { announceBookingsChanged, BOOKINGS_CHANGED } from "@/lib/useBookings";
import { useEvents } from "@/lib/useEvents";
import { fill, formatDate, formatInstant, formatPrice, formatTime } from "@/lib/format";

const textButton = "cursor-pointer font-medium text-forest underline underline-offset-4";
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

  // Keep asking while any booking is still on its way (being booked or cancelled), then tell the rest of the house how it ended
  const anyPending = bookings?.some((b) => b.status === "PENDING" || b.status === "CANCELLING") ?? false;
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
  const over = booking.status === "REJECTED" || booking.status === "CANCELLED";
  const waiting = booking.status === "PENDING" || booking.status === "CANCELLING";
  const title = event?.event ?? fill(t.unknownEvent, { id: booking.eventId });
  const status = {
    PENDING: m.booking.pending,
    CONFIRMED: t.confirmed,
    REJECTED: m.booking.rejected[booking.reason ?? "INVALID_REQUEST"],
    CANCELLING: t.cancelling,
    CANCELLED: t.cancelled,
  }[booking.status];

  return (
    <li className="grid grid-cols-[4.75rem_minmax(0,1fr)] border-t-2 border-dashed border-tear px-1 py-3 leading-snug">
      <span className="font-mono text-[0.78rem] font-bold leading-[1.75] text-stamp-deep">
        {event && formatDate(event.startsAt, locale, { day: "numeric", month: "short" })}
      </span>
      <div className="min-w-0">
        {event ? (
          <Link href={`/${locale}/events/${event.eventId}`} className={`font-semibold underline-offset-4 hover:underline ${over ? "text-muted line-through" : ""}`}>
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
        <p id={`status-${booking.bookingId}`} tabIndex={-1} role="status" className={`mt-1 flex outline-none items-start gap-1.5 text-[0.92rem] font-medium ${over ? "text-stamp-deep" : "text-forest"}`}>
          {waiting && <LoaderCircle aria-hidden className="mt-0.5 size-4 shrink-0 animate-spin" />}
          {status}
        </p>
        <p className="mt-1 text-sm text-muted">{fill(t.bookedAt, { date: formatInstant(booking.createdAt, locale) })}</p>
        {booking.status === "CONFIRMED" && <CancelBooking booking={booking} title={title} />}
      </div>
    </li>
  );
}

// Cancelling takes a second click. The keyboard focus follows: to the question, back when the answer is no,
// and to the status once it is sent.
function CancelBooking({ booking, title }: { booking: BookingResponse; title: string }) {
  const { m } = useI18n();
  const t = m.myTickets;
  const [step, setStep] = useState<"idle" | "asking" | "sending" | "kept">("idle");
  const [error, setError] = useState("");

  async function cancel() {
    setStep("sending");
    setError("");
    try {
      await getApi().cancelBooking(booking.bookingId);
      // The buttons are about to go away, so the focus moves to the booking's status
      document.getElementById(`status-${booking.bookingId}`)?.focus();
      announceBookingsChanged();
    } catch (e) {
      setError(e instanceof ApiError && e.problem.code === "EVENT_STARTED" ? t.cancelStarted : t.cancelFailed);
      setStep("kept");
    }
  }

  return (
    <div className="mt-1 text-sm">
      {step === "asking" || step === "sending" ? (
        <div role="group" aria-label={`${t.cancel}: ${title}`} className="flex flex-wrap gap-x-4 gap-y-1">
          <p className="w-full">{fill(t.cancelConfirm, { n: booking.ticketCount })}</p>
          <button type="button" disabled={step === "sending"} onClick={() => void cancel()} className={`${textButton} text-stamp-deep`}>
            {t.cancelYes}
          </button>
          <button type="button" autoFocus disabled={step === "sending"} onClick={() => setStep("kept")} className={textButton}>
            {t.cancelNo}
          </button>
        </div>
      ) : (
        <button type="button" autoFocus={step === "kept"} onClick={() => (setStep("asking"), setError(""))} className={textButton}>
          {t.cancel}
          <span className="sr-only">: {title}</span>
        </button>
      )}
      <p role="alert" className="mt-1 text-stamp-deep empty:hidden">
        {error}
      </p>
    </div>
  );
}
