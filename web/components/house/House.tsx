"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";
import { totalTickets, venues } from "@/content/catalogue";
import type { EventInventory } from "@/lib/api/types";
import { fill, formatDate, sortByDate } from "@/lib/format";
import { neighbour, placeOf, roomPath, rooms, type Room } from "@/lib/house";
import { useEvents } from "@/lib/useEvents";
import { useHungBookings } from "@/lib/useBookings";
import type { HouseControls } from "./engine";
import "./house.css";

const cities = new Set(venues.map((v) => v.city)).size;
// Where a typed key belongs to a field or a dialog, not to the house
const typing = "input, select, textarea, dialog, [contenteditable]";

// The theatre around every page: the drawing, the signs that lead into its rooms, and the sheet of paper that
// carries the page itself. Which room is open follows from the address.
export function House({ catalogue, footer, children }: { catalogue: EventInventory[]; footer: ReactNode; children: ReactNode }) {
  const { locale, m } = useI18n();
  const t = m.house;
  const router = useRouter();
  const pathname = usePathname();
  const events = sortByDate(useEvents(catalogue));
  const bookings = useHungBookings();

  const ids = events.map((e) => e.eventId);
  const place = placeOf(pathname, ids);
  const { room } = place;
  // The show that stays on stage while the visitor is in another room
  const [playing, setPlaying] = useState(place.show ?? ids[0]);
  if (place.show !== null && place.show !== playing) setPlaying(place.show);
  const lost = room === "hall" && place.show === null;
  const onStage = lost ? null : (place.show ?? playing);
  const event = events.find((e) => e.eventId === onStage);

  const [ready, setReady] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLCanvasElement>(null);
  const tickets = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const marquee = useRef<HTMLDivElement>(null);
  const signsRow = useRef<HTMLElement>(null);
  const house = useRef<HouseControls | null>(null);

  // What the drawing needs to know, as text, so it is told only when something really changed
  const shows = JSON.stringify(
    events.map((e) => ({
      id: e.eventId,
      name: e.event,
      date: formatDate(e.startsAt, locale, { day: "numeric", month: "short" }),
      left: Math.max(0, e.capacity),
      total: totalTickets(e),
    })),
  );
  const hung = JSON.stringify(
    bookings.map((b) => {
      const booked = events.find((e) => e.eventId === b.eventId);
      return { count: b.ticketCount, date: booked ? formatDate(booked.startsAt, locale, { day: "numeric", month: "short" }) : "" };
    }),
  );

  const start = useRef({ shows, hung, room, onStage, painted: t.painted });
  useEffect(() => {
    start.current = { shows, hung, room, onStage, painted: t.painted };
  });

  useEffect(() => {
    let left = false;
    // The drawing comes after the page, so text and links never wait for it
    void import("./engine").then(({ openHouse }) => {
      if (left || !sky.current || !tickets.current || !canvas.current || !root.current || !paper.current || !marquee.current) return;
      const now = start.current;
      house.current = openHouse(
        {
          sky: sky.current,
          tickets: tickets.current,
          canvas: canvas.current,
          root: root.current,
          paper: paper.current,
          marquee: marquee.current,
        },
        { words: now.painted, shows: JSON.parse(now.shows), room: now.room, show: now.onStage, onReady: () => setReady(true) },
      );
      house.current.setTickets(JSON.parse(now.hung));
    });
    return () => {
      left = true;
      house.current?.close();
      house.current = null;
    };
  }, []);

  useEffect(() => house.current?.setShows(JSON.parse(shows)), [shows]);
  useEffect(() => house.current?.setTickets(JSON.parse(hung)), [hung]);
  useEffect(() => house.current?.play(onStage), [onStage]);
  useEffect(() => house.current?.go(room), [room]);

  // On a phone the row of rooms is wider than the screen: keep the open room in sight
  useEffect(() => {
    const row = signsRow.current;
    const here = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && here) row.scrollLeft = here.offsetLeft - (row.clientWidth - here.offsetWidth) / 2;
  }, [room]);

  // Walking into another room: start at the top of its paper, and put the keyboard there
  const before = useRef({ pathname, room });
  const wentBack = useRef(false);
  useEffect(() => {
    const onBack = () => (wentBack.current = true);
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);
  useEffect(() => {
    const from = before.current;
    before.current = { pathname, room };
    if (from.pathname === pathname) return;
    page.current?.scrollTo({ top: 0, behavior: "instant" });
    if (from.room === room && room === "hall") return;
    // On a phone the whole page scrolls. Going back, the browser finds the old place by itself.
    if (!wentBack.current) window.scrollTo({ top: 0, behavior: "instant" });
    wentBack.current = false;
    if (room) main.current?.focus({ preventScroll: true });
    else if (from.room) root.current?.querySelector<HTMLElement>(`[data-sign="${from.room}"]`)?.focus({ preventScroll: true });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (room && from.room !== room && !calm)
      paper.current?.animate([{ opacity: 0, translate: "40px 0" }, {}], { duration: 450, easing: "cubic-bezier(.22,1,.36,1)" });
  }, [pathname, room]);

  function switchShow(by: 1 | -1) {
    const next = neighbour(ids, onStage, by);
    // In the hall the address names the show; the other shows don't pile up in the browser's history
    if (room === "hall") router.replace(`/${locale}/events/${next}`, { scroll: false });
    else setPlaying(next);
  }

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if ((e.target as HTMLElement).closest?.(typing) || document.querySelector("dialog[open]")) return;
      if (e.key === "Escape" && room) router.push(`/${locale}`);
      if ((!room || room === "hall") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        switchShow(e.key === "ArrowRight" ? 1 : -1);
      }
    };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // In the hall every show's page is loaded ahead, so switching doesn't have to wait for it, however fast it goes
  const ahead = room === "hall" ? ids.join() : "";
  useEffect(() => {
    for (const id of ahead.split(",")) if (id) router.prefetch(`/${locale}/events/${id}`, { kind: "full" });
  }, [ahead, locale, router]);

  // A sideways swipe over the picture switches the show
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const signs = useMemo(() => {
    const counts = { shows: catalogue.length, venues: venues.length, cities };
    return rooms.map((key) => ({ key, title: t.rooms[key].title, text: fill(t.rooms[key].text, counts) }));
  }, [catalogue.length, t]);
  const hrefOf = (key: Room) => `/${locale}${roomPath(key, playing)}`;
  const point = (key: Room | null) => () => house.current?.point(key);

  return (
    <div
      ref={root}
      className="house"
      data-room={room ?? "none"}
      data-ready={ready || undefined}
      data-lost={lost || undefined}
      onTouchStart={(e) => {
        const inside = (e.target as HTMLElement).closest(".house-page, .house-signs");
        swipe.current = inside ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        if (!swipe.current || (room && room !== "hall")) return;
        const x = e.changedTouches[0].clientX - swipe.current.x;
        const y = e.changedTouches[0].clientY - swipe.current.y;
        if (Math.abs(x) > 45 && Math.abs(x) > 2 * Math.abs(y)) switchShow(x < 0 ? 1 : -1);
      }}
    >
      <a href="#main" className="house-skip">
        {m.nav.skipToContent}
      </a>
      <canvas ref={sky} aria-hidden className="house-picture" />
      <div ref={tickets} aria-hidden className="house-picture house-tickets" />
      <canvas ref={canvas} aria-hidden className="house-picture" />
      {!ready && (
        <p aria-hidden className="house-waiting">
          {t.waiting}
        </p>
      )}

      <nav ref={signsRow} aria-label={t.label} className="house-signs">
        <Link href={`/${locale}`} prefetch className="house-sign house-sign-out">
          <b>{t.whole}</b>
        </Link>
        {signs.map(({ key, title, text }) => (
          <Link
            key={key}
            href={hrefOf(key)}
            prefetch
            data-sign={key}
            aria-current={room === key && !lost ? "page" : undefined}
            onPointerEnter={point(key)}
            onPointerLeave={point(null)}
            onFocus={point(key)}
            onBlur={point(null)}
            className="house-sign"
          >
            <b>{title}</b>
            <span>{text}</span>
          </Link>
        ))}
      </nav>
      {/* The rooms themselves can be clicked too; their signs already say the same to a keyboard or a screen reader */}
      {!room && (
        <div aria-hidden className="house-zones">
          {rooms.map((key) => (
            <Link
              key={key}
              href={hrefOf(key)}
              tabIndex={-1}
              prefetch={false}
              data-zone={key}
              onPointerEnter={point(key)}
              onPointerLeave={point(null)}
            />
          ))}
        </div>
      )}

      <div ref={marquee} role="group" aria-label={t.onStage} className="house-marquee">
        <button type="button" aria-label={t.previous} onClick={() => switchShow(-1)}>
          <Arrow d="M15 5l-7 7 7 7" />
        </button>
        <p aria-live="polite">
          <b>{event ? event.event.split(":")[0] : t.noShow}</b>
          {event && (
            <span>
              {formatDate(event.startsAt, locale, { day: "numeric", month: "short" })}, {event.venue.city}
            </span>
          )}
        </p>
        <button type="button" aria-label={t.next} onClick={() => switchShow(1)}>
          <Arrow d="M9 5l7 7-7 7" />
        </button>
      </div>

      <div ref={paper} className="house-paper">
        <div ref={page} className="house-page">
          <main ref={main} id="main" tabIndex={-1}>
            {children}
          </main>
          {room && footer}
        </div>
      </div>
      {!room && footer}
    </div>
  );
}

function Arrow({ d }: { d: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24">
      <path d={d} />
    </svg>
  );
}
