import type { ReactNode } from "react";
import { Check, ChevronDown, LoaderCircle, MapPin, Minus, Plus, UserRound } from "lucide-react";
import { SeatsMeter } from "@/components/events/SeatsMeter";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { Ticket3D } from "@/components/tickets/Ticket3D";
import { Stamp } from "./Stamp";
import { totalTickets } from "@/content/catalogue";
import type { HomeContent } from "@/content/home";
import { dateParts, formatDate, formatPrice, formatTime } from "@/lib/format";
import type { EventInventory } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";

const TICKETS = 2;

interface WindowProps {
  event: EventInventory;
  locale: Locale;
  m: Messages;
}

function FakeButton({ children }: { children: ReactNode }) {
  return <span className="block rounded-[10px] bg-forest px-3 py-2.5 text-center text-sm font-semibold text-surface">{children}</span>;
}

function ChooseWindow({ event, locale, m }: WindowProps) {
  const d = dateParts(event.startsAt, locale);
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        {[m.categories[event.category].title, event.venue.city].map((filter) => (
          <span key={filter} className="flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-forest">
            {filter}
            <ChevronDown className="size-3" />
          </span>
        ))}
      </div>
      <div className="mt-4 flex gap-3">
        <span className="flex w-12 shrink-0 flex-col items-center justify-center rounded-[10px] bg-sage/70 py-2 text-forest">
          <span className="font-display text-xl font-extrabold leading-none">{d.day}</span>
          <span className="label-mono mt-1 !text-[0.62rem]">{d.month}</span>
        </span>
        <span className="min-w-0">
          <strong className="block font-display text-[0.95rem] leading-snug tracking-[-0.03em] text-forest">{event.event}</strong>
          <span className="mt-1 flex items-start gap-1 text-xs leading-snug text-muted">
            <MapPin className="mt-px size-3 shrink-0" />
            {event.venue.name}
          </span>
        </span>
      </div>
      <SeatsMeter left={event.capacity} total={totalTickets(event)} locale={locale} m={m} className="mt-auto" />
      <p className="mt-3 flex items-baseline justify-between">
        <span className="font-display font-bold tracking-[-0.03em] text-forest">{formatPrice(event.ticketPrice, locale)}</span>
        <span className="text-xs text-muted">{m.event.perTicket}</span>
      </p>
    </>
  );
}

function SignInWindow({ m }: WindowProps) {
  return (
    <>
      <span className="grid size-10 place-items-center rounded-[12px] bg-sage text-forest">
        <UserRound className="size-5" />
      </span>
      <strong className="mt-3 block font-display text-[0.95rem] leading-snug tracking-[-0.03em] text-forest">{m.booking.signIn.title}</strong>
      <span className="mt-2 flex items-start gap-1.5 text-xs leading-snug text-muted">
        <Check className="mt-px size-3.5 shrink-0 text-forest" />
        {m.booking.signIn.note}
      </span>
      <div className="mt-auto">
        <FakeButton>{m.booking.signIn.button}</FakeButton>
      </div>
    </>
  );
}

function BookWindow({ event, locale, m }: WindowProps) {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-forest">{m.booking.tickets}</span>
        <span className="flex items-center gap-2.5 rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-forest">
          <Minus className="size-3.5" />
          <span className="font-display text-sm font-bold">{TICKETS}</span>
          <Plus className="size-3.5" />
        </span>
      </div>
      <div className="mt-4 flex items-baseline justify-between border-t border-dashed border-line pt-3">
        <span className="text-sm text-muted">{m.booking.total}</span>
        <span className="font-display text-lg font-bold tracking-[-0.03em] text-forest">{formatPrice(event.ticketPrice * TICKETS, locale)}</span>
      </div>
      <div className="mt-3">
        <FakeButton>{m.booking.book}</FakeButton>
      </div>
      <span className="mt-auto flex items-start gap-1.5 pt-3 text-xs leading-snug text-muted">
        <LoaderCircle className="mt-px size-3.5 shrink-0 animate-spin text-forest" />
        {m.booking.pending}
      </span>
    </>
  );
}

function TicketWindow({ event, locale, m }: WindowProps) {
  const t = m.booking;
  return (
    <>
      <div className="grid flex-1 place-items-center">
        <Ticket3D
          width={236}
          kicker={`${m.categories[event.category].title} · ${event.venue.city}`}
          title={event.event}
          meta={[
            { label: t.ticketLabels.date, value: formatDate(event.startsAt, locale, { day: "2-digit", month: "2-digit" }) },
            { label: t.ticketLabels.qty, value: String(TICKETS) },
            { label: t.ticketLabels.total, value: formatPrice(event.ticketPrice * TICKETS, locale) },
          ]}
          stub={<Stamp text={t.stamp.CONFIRMED} tone="confirmed" />}
          tilt={{ x: 6, y: -14, z: -4 }}
        />
      </div>
      <p className="flex justify-between gap-2 border-t border-dashed border-line pt-3 text-xs text-muted">
        <span>{formatDate(event.startsAt, locale, { weekday: "long" })}</span>
        <span>{formatTime(event.startsAt, locale)}</span>
      </p>
    </>
  );
}

const windows = [ChooseWindow, SignInWindow, BookWindow, TicketWindow];

// Four steps side by side, each with a small picture of the screen it happens on
export function BookingSteps({ c, event, locale, m }: { c: HomeContent["steps"] } & WindowProps) {
  const bars = [m.nav.events, event.event, m.booking.title, m.nav.myTickets];
  return (
    <section aria-labelledby="steps-title" className="relative bg-sage/45 py-20 lg:py-24">
      <div className="site-container">
        <p className="label-mono text-stamp-ink">{c.kicker}</p>
        <h2 id="steps-title" className="mt-3 max-w-[20ch]">
          {c.title}
        </h2>
        <ol className="mt-10 grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
          {c.items.map((step, i) => {
            const Window = windows[i];
            return (
              <ScrollReveal as="li" key={step.title} delay={0.02 * i} className="flex flex-col">
                <div
                  aria-hidden
                  className="flex h-[17.5rem] flex-col overflow-clip rounded-[16px] border border-line bg-surface shadow-[0_18px_40px_-28px_rgba(20,35,25,.45)]"
                >
                  <div className="flex items-center gap-1.5 border-b border-line bg-paper px-4 py-2.5">
                    <span className="size-2 shrink-0 rounded-full bg-stamp" />
                    <span className="size-2 shrink-0 rounded-full bg-sage-deep" />
                    <span className="label-mono ml-1.5 truncate !text-[0.62rem] text-muted">{bars[i]}</span>
                  </div>
                  <div className="flex min-h-0 flex-1 flex-col p-4">
                    <Window event={event} locale={locale} m={m} />
                  </div>
                </div>
                <div className="mt-5 flex gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-forest font-mono text-xs font-bold text-surface">{i + 1}</span>
                  <div className="min-w-0">
                    <h3 className="pt-1 !text-[1.1rem]">{step.title}</h3>
                    <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{step.text}</p>
                    <p className="mt-2 text-sm font-medium text-forest">{step.detail}</p>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
