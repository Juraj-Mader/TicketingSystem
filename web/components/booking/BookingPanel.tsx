"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LoaderCircle, LogOut, Minus, Plus } from "lucide-react";
import { hover } from "@/components/ui/hover";
import { Button, ButtonRow } from "@/components/ui/Button";
import { SeatsMeter } from "@/components/events/SeatsMeter";
import { Ticket3D } from "@/components/tickets/Ticket3D";
import { Stamp } from "@/components/sections/home/Stamp";
import { SignInModal } from "./SignInModal";
import { useI18n } from "@/components/providers/I18nProvider";
import { getApi } from "@/lib/api/client";
import { ApiError, MAX_TICKETS_PER_BOOKING, type BookingResponse, type EventInventory } from "@/lib/api/types";
import { bookingErrorKey, type BookingErrorKey } from "@/lib/bookingErrors";
import { announceBookingsChanged } from "@/lib/useBookingCount";
import { setDemoSession, useDemoSession } from "@/lib/demoSession";
import { useEvent } from "@/lib/useEvents";
import { fill, formatDate, formatPrice } from "@/lib/format";

const POLL_MS = 600;
const POLL_LIMIT = 50; // ~30 s, then stop asking (the booking stays in My tickets)

export function BookingPanel({ initial, total }: { initial: EventInventory; total: number }) {
  const { locale, m } = useI18n();
  const t = m.booking;
  const reduce = useReducedMotion();
  const event = useEvent(initial);
  const signedIn = useDemoSession();
  const [count, setCount] = useState(2);
  const [askSignIn, setAskSignIn] = useState(false);
  const [sending, setSending] = useState(false);
  const [booking, setBooking] = useState<BookingResponse | null>(null);
  const [error, setError] = useState<BookingErrorKey | null>(null);
  const [retryUntil, setRetryUntil] = useState(0);
  const [now, setNow] = useState(0);

  const left = Math.max(event.capacity, 0);
  const soldOut = left === 0;
  const max = Math.max(1, Math.min(MAX_TICKETS_PER_BOOKING, left));
  const chosen = Math.min(count, max);
  const waitSeconds = retryUntil > now ? Math.ceil((retryUntil - now) / 1000) : 0;

  // Count down a rate-limit wait
  useEffect(() => {
    if (!retryUntil) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [retryUntil]);

  // Follow a PENDING booking until it is CONFIRMED or REJECTED
  useEffect(() => {
    if (!booking || booking.status !== "PENDING") return;
    let tries = 0;
    let alive = true;
    let timer = 0;
    const poll = () => {
      timer = window.setTimeout(async () => {
        tries += 1;
        try {
          const latest = await getApi().getBooking(booking.bookingId);
          if (!alive) return;
          if (latest.status !== "PENDING") {
            setBooking(latest);
            announceBookingsChanged();
            return;
          }
        } catch {
          // keep trying; a blip should not lose the booking
        }
        if (alive && tries < POLL_LIMIT) poll();
      }, POLL_MS);
    };
    poll();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [booking]);

  // justSignedIn: called from the sign-in dialog, before the session hook has re-rendered
  async function book(justSignedIn = false) {
    if (!signedIn && !justSignedIn) {
      setAskSignIn(true);
      return;
    }
    setSending(true);
    setError(null);
    try {
      const created = await getApi().createBooking({ eventId: event.eventId, ticketCount: chosen });
      setBooking(created);
      announceBookingsChanged();
    } catch (e) {
      const key = bookingErrorKey(e);
      setError(key);
      if (key === "RATE_LIMITED" && e instanceof ApiError) {
        setRetryUntil(Date.now() + (e.retryAfterSeconds ?? 12) * 1000);
      }
    } finally {
      setSending(false);
    }
  }

  const errorText =
    error === "RATE_LIMITED" ? fill(t.errors.RATE_LIMITED, { s: waitSeconds || 1 }) : error ? t.errors[error] : "";
  const showRateError = error !== "RATE_LIMITED" || waitSeconds > 0;
  const statusTone = booking?.status === "CONFIRMED" ? "confirmed" : booking?.status === "REJECTED" ? "rejected" : "pending";

  return (
    <div className="rounded-[20px] border border-line bg-surface p-5 shadow-[0_24px_60px_-34px_rgba(20,35,25,.45)] sm:p-6">
      <AnimatePresence mode="wait" initial={false}>
        {booking ? (
          <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* The ticket prints out of the panel */}
            <div className="-mx-2 overflow-clip px-2 pb-6 pt-3">
              <motion.div
                initial={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)", y: -16 }}
                animate={reduce ? { opacity: 1 } : { clipPath: "inset(0 0 0% 0)", y: 0 }}
                transition={{ duration: reduce ? 0.15 : 1.1, ease: [0.22, 1, 0.36, 1] }}
                className="flex justify-center"
              >
                <Ticket3D
                  width={300}
                  decorative={false}
                  variant={booking.status === "REJECTED" ? "paper" : "surface"}
                  kicker={`${m.categories[event.category].title} · ${event.venue.city}`}
                  title={event.event}
                  meta={[
                    { label: t.ticketLabels.date, value: formatDate(event.startsAt, locale, { day: "2-digit", month: "2-digit" }) },
                    { label: t.ticketLabels.qty, value: String(booking.ticketCount) },
                    { label: t.ticketLabels.total, value: formatPrice(booking.totalPrice, locale) },
                  ]}
                  stub={<Stamp text={t.stamp[booking.status]} tone={statusTone} />}
                />
              </motion.div>
            </div>
            <p role="status" aria-live="polite" className={`mt-2 flex items-start gap-2 text-[0.95rem] ${booking.status === "REJECTED" ? "text-stamp-ink" : "text-ink"}`}>
              {booking.status === "PENDING" && <LoaderCircle aria-hidden className="mt-0.5 size-4 shrink-0 animate-spin text-forest" />}
              {booking.status === "PENDING" ? t.pending : booking.status === "CONFIRMED" ? t.confirmed : t.rejected[booking.reason ?? "INVALID_REQUEST"]}
            </p>
            <p className="label-mono mt-3 truncate !text-[0.62rem] text-muted">ID {booking.bookingId}</p>
            <ButtonRow className="mt-5">
              <Button href={`/${locale}/my-tickets`} arrow size="sm">
                {t.viewTickets}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setBooking(null)}>
                {t.bookMore}
              </Button>
            </ButtonRow>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <h2 className="!text-[1.2rem]">{t.title}</h2>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-[1.8rem] font-extrabold tracking-[-0.04em] text-forest">{formatPrice(event.ticketPrice, locale)}</span>
              <span className="text-sm text-muted">{m.event.perTicket}</span>
            </p>
            <SeatsMeter left={left} total={total} locale={locale} m={m} className="mt-4" />

            <div className="mt-6 flex items-center justify-between gap-4">
              <span id="ticket-count-label" className="text-sm font-medium text-forest">
                {t.tickets}
              </span>
              <div role="group" aria-labelledby="ticket-count-label" className="flex items-center rounded-[12px] border border-line bg-paper p-1">
                <button type="button" onClick={() => setCount(Math.max(1, chosen - 1))} disabled={chosen <= 1 || soldOut} aria-label={t.fewer} className={`grid size-10 place-items-center rounded-[9px] text-forest disabled:pointer-events-none disabled:opacity-35 ${hover.quiet}`}>
                  <Minus aria-hidden className="size-4" />
                </button>
                <output aria-live="polite" className="w-10 text-center font-display text-lg font-bold text-forest">
                  {soldOut ? 0 : chosen}
                </output>
                <button type="button" onClick={() => setCount(Math.min(max, chosen + 1))} disabled={chosen >= max || soldOut} aria-label={t.more} className={`grid size-10 place-items-center rounded-[9px] text-forest disabled:pointer-events-none disabled:opacity-35 ${hover.quiet}`}>
                  <Plus aria-hidden className="size-4" />
                </button>
              </div>
            </div>

            <div className="mt-5 flex items-baseline justify-between border-t border-dashed border-line pt-4">
              <span className="text-sm text-muted">{t.total}</span>
              <span className="font-display text-xl font-bold tracking-[-0.03em] text-forest">{formatPrice(soldOut ? 0 : event.ticketPrice * chosen, locale)}</span>
            </div>

            <Button onClick={() => book()} arrow disabled={soldOut || sending || waitSeconds > 0} className="mt-5 w-full">
              {soldOut ? t.soldOut : sending ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : t.book}
            </Button>
            <p role="alert" className="mt-3 min-h-[1.25rem] text-sm text-stamp-ink">
              {showRateError ? errorText : ""}
            </p>
            <p className="text-xs leading-relaxed text-muted">{t.maxNote}</p>
            {signedIn && (
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
                <span className="flex items-center gap-2">
                  <span aria-hidden className="size-2 rounded-full bg-forest" />
                  {t.signedInAs}
                </span>
                <button type="button" onClick={() => setDemoSession(false)} className="inline-flex items-center gap-1 font-medium text-forest hover:underline">
                  <LogOut aria-hidden className="size-3.5" />
                  {t.signOut}
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <SignInModal
        open={askSignIn}
        onClose={() => setAskSignIn(false)}
        onSignedIn={() => {
          setAskSignIn(false);
          // Carry on with the booking the visitor asked for
          void book(true);
        }}
      />
    </div>
  );
}
