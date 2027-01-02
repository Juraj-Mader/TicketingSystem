import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbLd } from "@/lib/structuredData";
import { pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { events, totalTickets } from "@/content/catalogue";
import { getDemoCatalogue } from "@/content/demoCatalogue.server";
import { toEventView } from "@/content/events";
import { formatEventDate, formatNumber, formatTime } from "@/lib/format";
import { BookingPanel } from "@/components/booking/BookingPanel";
import { VenueMap } from "@/components/events/VenueMap";

export async function generateStaticParams() {
  return events.map((event) => ({ id: String(event.eventId) }));
}

async function findEvent(params: Promise<{ id: string }>) {
  const { id } = await params;
  return (await getDemoCatalogue()).find((event) => String(event.eventId) === id);
}

export async function generateMetadata({ params }: PageProps<"/[locale]/events/[id]">): Promise<Metadata> {
  const locale = await getLocale();
  const event = await findEvent(params);
  if (!event) return {};
  const view = toEventView(event, locale);
  return pageMetadata(locale, `/events/${event.eventId}`, { title: `${event.event} · ${event.venue.city}`, description: view.content.description });
}

// The event comes from the URL, so it renders inside Suspense: the house around it is shared
// by every event link and prefetched once
export default function EventPage({ params }: PageProps<"/[locale]/events/[id]">) {
  return (
    <Suspense fallback={<EventSkeleton />}>
      <EventDetails params={params} />
    </Suspense>
  );
}

// As tall as a real page, so nothing jumps, and only visible when loading takes a while
function EventSkeleton() {
  return (
    <div aria-hidden className="grid min-h-[75rem] content-start gap-4 opacity-0 motion-safe:animate-[appear_.3s_.35s_forwards]">
      <div className="h-7 w-4/5 bg-tear/40" />
      <div className="h-24 bg-tear/25" />
      <div className="h-44 bg-tear/25" />
    </div>
  );
}

async function EventDetails({ params }: { params: Promise<{ id: string }> }) {
  const locale = await getLocale();
  const m = getMessages(locale);
  const event = await findEvent(params);
  if (!event) notFound();
  const view = toEventView(event, locale);
  const t = m.eventPage;
  const { venue } = event;

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: t.breadcrumb, path: `/${locale}/events` },
          { name: m.categories[event.category].title, path: `/${locale}/events?category=${event.category}` },
          { name: event.event, path: `/${locale}/events/${event.eventId}` },
        ])}
      />
      <h1>{event.event}</h1>
      <dl className="my-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 border-y-2 border-dashed border-tear py-3.5 [&>dd]:text-right [&>dd]:font-semibold [&>dt]:text-muted">
        <dt>{m.event.date}</dt>
        <dd>{formatEventDate(event.startsAt, locale)}</dd>
        <dt>{m.event.time}</dt>
        <dd>{formatTime(event.startsAt, locale)}</dd>
        <dt>{m.event.venue}</dt>
        <dd>{venue.name.includes(venue.city) ? venue.name : `${venue.name}, ${venue.city}`}</dd>
      </dl>
      {/* A new form for each show: switching shows must not carry over a message or a half-made booking */}
      <BookingPanel key={event.eventId} initial={event} total={totalTickets(event)} />

      <h2 className="mt-7">{t.about}</h2>
      <p className="mt-2">{view.content.description}</p>

      {view.content.programme.length > 0 && (
        <>
          <h2 className="mt-7">{t.programme}</h2>
          <ol className="mt-2 grid gap-1.5">
            {view.content.programme.map((item) => (
              <li key={item.time + item.label} className="grid grid-cols-[4.75rem_minmax(0,1fr)]">
                <span className="font-mono text-[0.78rem] font-bold leading-[2] text-stamp-deep">{item.time}</span>
                {item.label}
              </li>
            ))}
          </ol>
          <p className="mt-2 text-sm text-muted">{t.doorsNote}</p>
        </>
      )}

      <h2 className="mt-7">{t.venue}</h2>
      <p className="mt-2">
        <b className="font-semibold">{venue.name}</b>
        <br />
        {venue.address}, {venue.city}, {venue.country}
        <br />
        {m.event.capacity}: {formatNumber(venue.totalCapacity, locale)}
      </p>
      <div className="mt-3">
        <VenueMap key={venue.id} venue={venue} />
      </div>
    </>
  );
}
