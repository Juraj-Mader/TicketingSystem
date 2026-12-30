"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LoaderCircle, RotateCcw, Ticket } from "lucide-react";
import { hover } from "@/components/ui/hover";
import { Button, ButtonRow } from "@/components/ui/Button";
import { Stamp } from "@/components/sections/home/Stamp";
import { SignInModal } from "@/components/booking/SignInModal";
import { useI18n } from "@/components/providers/I18nProvider";
import { dataMode, getApi } from "@/lib/api/client";
import type { BookingResponse, EventInventory } from "@/lib/api/types";
import { bookingErrorKey } from "@/lib/bookingErrors";
import { useDemoSession } from "@/lib/demoSession";
import { announceBookingsChanged, BOOKINGS_CHANGED } from "@/lib/useBookingCount";
import { useEvents } from "@/lib/useEvents";
import { dateParts, fill, formatInstant, formatPrice, formatTime } from "@/lib/format";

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

  // Keep asking while any booking is still PENDING
  const anyPending = bookings?.some((b) => b.status === "PENDING") ?? false;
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

  if (!hydrated) {
    return <ListSkeleton />;
  }

  if (!signedIn) {
    return (
      <div className="rounded-[20px] border border-line bg-surface p-6 sm:p-8">
        <span className="grid size-12 place-items-center rounded-[12px] bg-sage text-forest">
          <Ticket aria-hidden className="size-6" />
        </span>
        <h2 className="mt-5 !text-[1.35rem]">{t.signInTitle}</h2>
        <p className="measure mt-3 text-muted">{t.signInText}</p>
        <Button className="mt-6" arrow onClick={() => setAskSignIn(true)}>
          {t.signInButton}
        </Button>
        <SignInModal open={askSignIn} onClose={() => setAskSignIn(false)} onSignedIn={() => setAskSignIn(false)} />
      </div>
    );
  }

  const byId = new Map(events.map((e) => [e.eventId, e]));
  const canReset = dataMode === "mock";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <p className="label-mono text-muted" aria-live="polite">
          {bookings ? fill(t.count, { n: totalItems }) : ""}
        </p>
        {canReset && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {askReset ? (
              <>
                <span className="text-ink">{t.resetConfirm}</span>
                <button type="button" onClick={reset} className={`rounded-[10px] bg-stamp px-3 py-1.5 font-medium text-surface ${hover.solid}`}>
                  {t.resetYes}
                </button>
                <button type="button" onClick={() => setAskReset(false)} className={`rounded-[10px] px-3 py-1.5 font-medium text-forest ${hover.quiet}`}>
                  {t.resetNo}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => (setAskReset(true), setNotice(""))} className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 font-medium text-forest ${hover.quiet}`}>
                <RotateCcw aria-hidden className="size-4" />
                {t.reset}
              </button>
            )}
          </div>
        )}
      </div>
      <p role="status" className="min-h-6 pt-2 text-sm text-forest">
        {notice}
      </p>

      {error ? (
        <div role="alert" className="mt-4 rounded-[16px] border border-line bg-surface p-6">
          <p className="text-stamp-ink">{error}</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => void refresh()}>
            {t.retry}
          </Button>
        </div>
      ) : bookings === null ? (
        <ListSkeleton />
      ) : bookings.length === 0 ? (
        <div className="mt-4 rounded-[20px] border border-dashed border-line p-8 text-center">
          <h2 className="!text-[1.35rem]">{t.emptyTitle}</h2>
          <p className="mx-auto mt-3 max-w-md text-muted">{t.emptyText}</p>
          <ButtonRow className="mt-6 justify-center">
            <Button href={`/${locale}/events`} arrow>
              {t.browse}
            </Button>
          </ButtonRow>
        </div>
      ) : (
        <>
          <ul className="mt-4 grid gap-4">
            <AnimatePresence initial={false}>
              {bookings.map((booking) => (
                <BookingRow key={booking.bookingId} booking={booking} event={byId.get(booking.eventId)} />
              ))}
            </AnimatePresence>
          </ul>
          {bookings.length < totalItems && (
            <div className="mt-8 flex justify-center">
              <Button variant="secondary" onClick={() => setPages((p) => p + 1)}>
                {t.loadMore}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function BookingRow({ booking, event }: { booking: BookingResponse; event?: EventInventory }) {
  const { locale, m } = useI18n();
  const t = m.myTickets;
  const reduce = useReducedMotion();
  const tone = booking.status === "CONFIRMED" ? "confirmed" : booking.status === "REJECTED" ? "rejected" : "pending";
  const parts = event ? dateParts(event.startsAt, locale) : null;
  const title = event?.event ?? fill(t.unknownEvent, { id: booking.eventId });
  const message =
    booking.status === "PENDING" ? m.booking.pending : booking.status === "REJECTED" ? m.booking.rejected[booking.reason ?? "INVALID_REQUEST"] : null;

  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0 }}
      className={`relative grid grid-cols-[4.5rem_minmax(0,1fr)] overflow-clip rounded-[16px] border border-line sm:grid-cols-[5.5rem_minmax(0,1fr)_9rem] ${
        booking.status === "REJECTED" ? "bg-paper" : "bg-surface"
      } ${booking.status === "PENDING" ? "shimmer" : ""}`}
    >
      {/* Date stub */}
      <div className={`flex flex-col items-center justify-center gap-0.5 border-r border-dashed border-line px-2 py-4 text-center ${booking.status === "REJECTED" ? "text-muted" : "text-forest"}`}>
        {parts ? (
          <>
            <span className="label-mono !text-[0.62rem]">{parts.month}</span>
            <span className="font-display text-[1.7rem] font-extrabold leading-none tracking-[-0.04em]">{parts.day}</span>
            <span className="label-mono !text-[0.62rem] text-muted">{parts.weekday}</span>
          </>
        ) : (
          <Ticket aria-hidden className="size-6" />
        )}
      </div>

      {/* Details */}
      <div className="min-w-0 px-4 py-4 sm:px-5">
        {event ? (
          <Link href={`/${locale}/events/${event.eventId}`} className={`block font-display sm:truncate text-[1.05rem] font-bold tracking-[-0.02em] hover:underline ${booking.status === "REJECTED" ? "text-muted line-through decoration-1" : "text-forest"}`}>
            {title}
          </Link>
        ) : (
          <p className="font-display text-[1.05rem] font-bold text-forest sm:truncate">{title}</p>
        )}
        {event && (
          <p className="mt-0.5 truncate text-sm text-muted">
            {event.venue.name}, {event.venue.city} · {formatTime(event.startsAt, locale)}
          </p>
        )}
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
          <span>{fill(t.tickets, { n: booking.ticketCount })}</span>
          <span className="sm:hidden">
            {t.total}: <span className="font-mono">{formatPrice(booking.totalPrice, locale)}</span>
          </span>
          <span className="text-muted">{fill(t.bookedAt, { date: formatInstant(booking.createdAt, locale) })}</span>
        </p>
        {message && (
          <p className={`mt-2 flex items-start gap-1.5 text-sm ${booking.status === "REJECTED" ? "text-stamp-ink" : "text-forest"}`}>
            {booking.status === "PENDING" && <LoaderCircle aria-hidden className="mt-0.5 size-3.5 shrink-0 animate-spin" />}
            {message}
          </p>
        )}
        <p className="label-mono mt-2 truncate !text-[0.58rem] text-muted">ID {booking.bookingId}</p>
        {/* On small screens the stamp sits under the details */}
        <div className="mt-3 w-24 text-[1.6rem] sm:hidden" aria-hidden>
          <Stamp text={m.booking.stamp[booking.status]} tone={tone} />
        </div>
      </div>

      {/* Status stub */}
      <div className="hidden flex-col items-center justify-center gap-2 border-l border-dashed border-line px-3 py-4 sm:flex">
        <div className="w-full text-[1.9rem]">
          <Stamp text={m.booking.stamp[booking.status]} tone={tone} />
        </div>
        <span className="font-mono text-sm text-ink">{formatPrice(booking.totalPrice, locale)}</span>
      </div>
      <span className="sr-only">{m.booking.stamp[booking.status]}</span>
    </motion.li>
  );
}

function ListSkeleton() {
  return (
    <div aria-hidden className="mt-4 grid gap-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="shimmer h-28 rounded-[16px] border border-line bg-surface" />
      ))}
    </div>
  );
}
