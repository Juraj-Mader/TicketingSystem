"use client";

import { useRef, useState, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EventCard } from "@/components/events/EventCard";
import { useEvents } from "@/lib/useEvents";
import { sortByDate } from "@/lib/format";
import { totalTickets } from "@/content/catalogue";
import { useI18n } from "@/components/providers/I18nProvider";
import type { EventInventory } from "@/lib/api/types";

// A horizontal, draggable rail of the next events (mouse drag, touch swipe, buttons, keyboard scroll)
export function EventRail({ initial, prev, next, label }: { initial: EventInventory[]; prev: string; next: string; label: string }) {
  const { locale, m } = useI18n();
  const events = sortByDate(useEvents(initial)).slice(0, 9);
  const scroller = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);

  const step = (direction: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    const card = el.querySelector("li");
    el.scrollBy({ left: direction * ((card?.clientWidth ?? 300) + 16) * 2, behavior: "smooth" });
  };

  const onPointerDown = (e: PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== "mouse" || !scroller.current) return;
    drag.current = { x: e.clientX, left: scroller.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLUListElement>) => {
    const d = drag.current;
    if (!d || !scroller.current) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 5) {
      d.moved = true;
      setDragging(true);
      scroller.current.setPointerCapture(e.pointerId);
    }
    if (d.moved) scroller.current.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    if (drag.current?.moved) {
      // Let the click that ends a drag not open a card
      window.setTimeout(() => setDragging(false), 0);
    }
    drag.current = null;
  };

  return (
    <div className="relative">
      <ul
        ref={scroller}
        aria-label={label}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(e) => {
          if (dragging) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        className={`no-scrollbar flex gap-4 overflow-x-auto pb-6 pt-2 [padding-inline:max(1rem,calc((100%-1360px)/2+1rem))] sm:[padding-inline:max(1.5rem,calc((100%-1360px)/2+1.5rem))] lg:[padding-inline:max(2rem,calc((100%-1360px)/2+2rem))] ${
          dragging ? "cursor-grabbing select-none" : "cursor-grab snap-x snap-mandatory"
        } [scroll-padding-inline:max(1rem,calc((100%-1360px)/2+1rem))]`}
      >
        {events.map((event) => (
          <li key={event.eventId} className="w-[min(19.5rem,82vw)] shrink-0 snap-start">
            <EventCard event={event} total={totalTickets(event)} locale={locale} m={m} draggable={false} className="h-full" />
          </li>
        ))}
      </ul>
      <div className="site-container flex justify-end gap-2">
        <button type="button" onClick={() => step(-1)} aria-label={prev} className="grid size-11 place-items-center rounded-[10px] border border-line bg-surface text-forest transition-colors hover:border-forest hover:bg-forest hover:text-surface active:scale-[0.97]">
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <button type="button" onClick={() => step(1)} aria-label={next} className="grid size-11 place-items-center rounded-[10px] border border-line bg-surface text-forest transition-colors hover:border-forest hover:bg-forest hover:text-surface active:scale-[0.97]">
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>
    </div>
  );
}
