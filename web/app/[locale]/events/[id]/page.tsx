import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbLd } from "@/lib/structuredData";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, ChevronRight, Clock, MapPin, Users } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { events, totalTickets } from "@/content/catalogue";
import { getDemoCatalogue } from "@/content/demoCatalogue.server";
import { toEventView } from "@/content/events";
import { formatDate, formatEventDate, formatNumber, formatTime } from "@/lib/format";
import { BookingPanel } from "@/components/booking/BookingPanel";
import { VenueMap } from "@/components/events/VenueMap";
import { Ticket3D } from "@/components/tickets/Ticket3D";
import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { ScrollReveal } from "@/components/motion/ScrollReveal";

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

// The event comes from the URL, so it renders inside Suspense: the page shell (header, footer) is shared
// by every event link and prefetched once
export default function EventPage({ params }: PageProps<"/[locale]/events/[id]">) {
  return (
    <Suspense fallback={<EventSkeleton />}>
      <EventDetails params={params} />
    </Suspense>
  );
}

function EventSkeleton() {
  return (
    <div aria-hidden className="site-container pb-24 pt-[calc(var(--header-offset)+2.5rem)] lg:pt-[calc(var(--header-offset)+3.5rem)]">
      <div className="h-4 w-48 rounded bg-line/60" />
      <div className="mt-10 h-3 w-24 rounded bg-line/60" />
      <div className="mt-4 h-14 w-full max-w-xl rounded-[12px] bg-line/50" />
      <div className="mt-8 grid max-w-3xl gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-10 rounded-[10px] bg-line/40" />
        ))}
      </div>
      <div className="mt-16 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="h-48 rounded-[16px] bg-line/30" />
        <div className="h-96 rounded-[20px] bg-line/30" />
      </div>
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

  const facts = [
    { Icon: CalendarDays, label: m.event.date, value: formatEventDate(event.startsAt, locale) },
    { Icon: Clock, label: m.event.time, value: formatTime(event.startsAt, locale) },
    { Icon: MapPin, label: m.event.venue, value: `${event.venue.name}, ${event.venue.city}` },
  ];

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: t.breadcrumb, path: `/${locale}/events` },
          { name: m.categories[event.category].title, path: `/${locale}/events?category=${event.category}` },
          { name: event.event, path: `/${locale}/events/${event.eventId}` },
        ])}
      />
      <header className="relative isolate overflow-clip pb-10 pt-[calc(var(--header-offset)+2.5rem)] lg:pb-16 lg:pt-[calc(var(--header-offset)+3.5rem)]">
        <div aria-hidden className="dot-matrix absolute inset-0 -z-20 opacity-50 [mask-image:linear-gradient(to_bottom,#000,transparent)]" />
        <div aria-hidden className="absolute -right-48 -top-40 -z-20 size-[40rem] rounded-full bg-[radial-gradient(circle,var(--color-sage)_0%,transparent_65%)]" />
        <ParallaxLayer drift={90} rotate={[-6, 3]} className="pointer-events-none absolute -right-32 top-[calc(var(--header-offset)+2rem)] -z-10 hidden md:block lg:-right-20">
          <Ticket3D
            width={340}
            variant={view.content.tint === "forest" ? "forest" : view.content.tint === "stamp" ? "stamp" : view.content.tint === "sage" ? "sage" : "surface"}
            kicker={`${m.categories[event.category].title} · ${event.venue.city}`}
            title={event.event}
            meta={[
              { label: "DATE", value: formatDate(event.startsAt, locale, { day: "2-digit", month: "2-digit" }) },
              { label: "TIME", value: formatTime(event.startsAt, locale) },
            ]}
            code={`PF-${String(event.eventId).padStart(4, "0")}`}
            tilt={{ x: 14, y: -26, z: -8 }}
            className="opacity-95"
          />
        </ParallaxLayer>
        <div className="site-container">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
              <li>
                <Link href={`/${locale}/events`} className="hover:text-forest hover:underline">
                  {t.breadcrumb}
                </Link>
              </li>
              <li aria-hidden>
                <ChevronRight className="size-3.5" />
              </li>
              <li>
                <Link href={`/${locale}/events?category=${event.category}`} className="hover:text-forest hover:underline">
                  {m.categories[event.category].title}
                </Link>
              </li>
              <li aria-hidden>
                <ChevronRight className="size-3.5" />
              </li>
              <li aria-current="page" className="max-w-[16rem] truncate text-ink">
                {event.event}
              </li>
            </ol>
          </nav>
          <p className="label-mono mt-8 text-stamp-ink">{m.categories[event.category].title}</p>
          <h1 className="mt-3 max-w-[20ch] md:max-w-[min(20ch,calc(100%-18rem))]">{event.event}</h1>
          <dl className="mt-8 grid max-w-3xl gap-4 sm:grid-cols-3">
            {facts.map(({ Icon, label, value }) => (
              <div key={label} className="flex gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-sage text-forest">
                  <Icon aria-hidden className="size-[18px]" />
                </span>
                <div className="min-w-0">
                  <dt className="label-mono !text-[0.64rem] text-muted">{label}</dt>
                  <dd className="mt-0.5 text-ink">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="site-container grid grid-cols-1 gap-12 pb-24 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
        <div className="order-2 min-w-0 lg:order-1">
          <ScrollReveal>
            <section aria-labelledby="about-title">
              <h2 id="about-title" className="!text-[1.5rem]">
                {t.about}
              </h2>
              <p className="measure mt-4 text-[1.05rem]">{view.content.description}</p>
            </section>
          </ScrollReveal>

          {view.content.programme.length > 0 && (
            <ScrollReveal>
              <section aria-labelledby="programme-title" className="mt-14">
                <h2 id="programme-title" className="!text-[1.5rem]">
                  {t.programme}
                </h2>
                <ol className="relative mt-6 border-l-2 border-dashed border-line pl-6">
                  {view.content.programme.map((item) => (
                    <li key={item.time + item.label} className="relative pb-6 last:pb-0">
                      <span aria-hidden className="absolute -left-[33px] top-1 size-4 rounded-full border-[3px] border-paper bg-forest" />
                      <span className="label-mono text-stamp-ink">{item.time}</span>
                      <p className="mt-1 font-medium text-ink">{item.label}</p>
                    </li>
                  ))}
                </ol>
                <p className="mt-4 text-sm text-muted">{t.doorsNote}</p>
              </section>
            </ScrollReveal>
          )}

          <ScrollReveal>
            <section aria-labelledby="venue-title" className="mt-14">
              <h2 id="venue-title" className="!text-[1.5rem]">
                {t.venue}
              </h2>
              <div className="mt-6 rounded-[16px] border border-line bg-surface p-5">
                <p className="font-display text-lg font-bold text-forest">{event.venue.name}</p>
                <p className="mt-1 text-muted">
                  {event.venue.address}, {event.venue.city}, {event.venue.country}
                </p>
                <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                  <Users aria-hidden className="size-4" />
                  {m.event.capacity}: <span className="font-mono text-ink">{formatNumber(event.venue.totalCapacity, locale)}</span>
                </p>
              </div>
              <div id="venue-map" className="mt-4">
                <VenueMap venue={event.venue} />
              </div>
            </section>
          </ScrollReveal>
        </div>

        <aside aria-label={m.booking.title} className="order-1 lg:order-2">
          <div className="lg:sticky lg:top-[calc(var(--header-offset)+1.5rem)]">
            <BookingPanel initial={event} total={totalTickets(event)} />
            <p className="mt-3 px-1 text-xs text-muted">{t.eurNote}</p>
          </div>
        </aside>
      </div>
    </>
  );
}
