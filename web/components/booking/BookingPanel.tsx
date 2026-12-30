"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SignInModal } from "./SignInModal";
import { useI18n } from "@/components/providers/I18nProvider";
import { getApi } from "@/lib/api/client";
import { ApiError, MAX_TICKETS_PER_BOOKING, type EventInventory } from "@/lib/api/types";
import { bookingErrorKey, type BookingErrorKey } from "@/lib/bookingErrors";
import { announceBookingsChanged } from "@/lib/useBookings";
import { setDemoSession, useDemoSession } from "@/lib/demoSession";
import { useEvent } from "@/lib/useEvents";
import { fill, formatNumber, formatPrice } from "@/lib/format";

const step = "grid size-11 cursor-pointer place-items-center border-2 border-forest text-forest transition-colors hover:bg-[#dcd0a8] disabled:pointer-events-none disabled:opacity-35";

// How many tickets, the price, and Book. A booking leads to My tickets, where it is confirmed and hung on a hook.
export function BookingPanel({ initial, total }: { initial: EventInventory; total: number }) {
  const { locale, m } = useI18n();
  const t = m.booking;
  const router = useRouter();
  const event = useEvent(initial);
  const signedIn = useDemoSession();
  const [count, setCount] = useState(2);
  const [askSignIn, setAskSignIn] = useState(false);
  const [sending, setSending] = useState(false);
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

  // justSignedIn: called from the sign-in dialog, before the session hook has re-rendered
  async function book(justSignedIn = false) {
    if (!signedIn && !justSignedIn) {
      setAskSignIn(true);
      return;
    }
    setSending(true);
    setError(null);
    try {
      await getApi().createBooking({ eventId: event.eventId, ticketCount: chosen });
      announceBookingsChanged();
      router.push(`/${locale}/my-tickets`);
    } catch (e) {
      const key = bookingErrorKey(e);
      setError(key);
      if (key === "RATE_LIMITED" && e instanceof ApiError) {
        setRetryUntil(Date.now() + (e.retryAfterSeconds ?? 12) * 1000);
      }
      setSending(false);
    }
  }

  const errorText = error === "RATE_LIMITED" ? fill(t.errors.RATE_LIMITED, { s: waitSeconds || 1 }) : error ? t.errors[error] : "";
  const showError = error !== "RATE_LIMITED" || waitSeconds > 0;

  return (
    <section aria-label={t.title}>
      <p className="flex items-baseline justify-between gap-4">
        <span className="text-muted">{m.event.seatsLeft}</span>
        <span className="text-right font-semibold">
          {formatNumber(left, locale)} {m.event.of} {formatNumber(total, locale)}
        </span>
      </p>
      <p className="mt-3 text-[0.92rem] text-muted">{fill(m.house.seats, { n: formatNumber(Math.max(1, Math.round(total / 200)), locale) })}</p>
      <div className="my-4 flex items-center justify-between gap-3">
        <p className="leading-snug">
          <b className="font-display text-[1.15rem] tracking-[-0.04em] text-forest">{formatPrice(soldOut ? 0 : event.ticketPrice * chosen, locale)}</b>
          <span className="block text-sm text-muted">
            {formatPrice(event.ticketPrice, locale)} {m.event.perTicket}
          </span>
        </p>
        <div role="group" aria-label={t.tickets} className="flex items-center">
          <button type="button" onClick={() => setCount(Math.max(1, chosen - 1))} disabled={chosen <= 1 || soldOut} aria-label={t.fewer} className={step}>
            <Minus aria-hidden className="size-4" />
          </button>
          <output aria-live="polite" className="w-11 text-center font-display font-bold text-forest">
            {soldOut ? 0 : chosen}
          </output>
          <button type="button" onClick={() => setCount(Math.min(max, chosen + 1))} disabled={chosen >= max || soldOut} aria-label={t.more} className={step}>
            <Plus aria-hidden className="size-4" />
          </button>
        </div>
      </div>
      <Button onClick={() => book()} disabled={soldOut || sending || waitSeconds > 0} className="w-full">
        {soldOut ? t.soldOut : sending ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : t.book}
      </Button>
      <p role="alert" className="mt-2 text-sm text-stamp-deep empty:hidden">
        {showError ? errorText : ""}
      </p>
      <p className="mt-2 text-sm text-muted">{t.maxNote}</p>
      {signedIn && (
        <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm text-muted">
          {t.signedInAs}
          <button type="button" onClick={() => setDemoSession(false)} className="cursor-pointer font-medium text-forest underline underline-offset-4">
            {t.signOut}
          </button>
        </p>
      )}
      <SignInModal
        open={askSignIn}
        onClose={() => setAskSignIn(false)}
        onSignedIn={() => {
          setAskSignIn(false);
          // Carry on with the booking the visitor asked for
          void book(true);
        }}
      />
    </section>
  );
}
