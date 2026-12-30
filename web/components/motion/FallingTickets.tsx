"use client";

import { useEffect, useRef } from "react";
import { Ticket3D, type Ticket3DProps } from "@/components/tickets/Ticket3D";
import { CONFIG, advance, blowWind, predict, scatter, type Env, type Ticket } from "@/lib/ticketMotion";

// The site's own ticket designs. The first four are the ones phones get.
const designs: Pick<Ticket3DProps, "variant" | "kicker" | "title" | "meta" | "code">[] = [
  { variant: "surface", kicker: "Admit one · Row 14", title: "Northbound Echoes", meta: [{ label: "DATE", value: "12.06." }, { label: "SEAT", value: "27" }], code: "PF-0001" },
  { variant: "sage", kicker: "Standing · Zone C", title: "Lucerna Late Session", meta: [{ label: "DATE", value: "06.02." }, { label: "GATE", value: "A" }], code: "PF-0010" },
  { variant: "forest", kicker: "Press · Pit", title: "Velvet Static", meta: [{ label: "DATE", value: "05.03." }], code: "PF-0006" },
  { variant: "stamp", kicker: "Admit one · Row 3", title: "Steel City Derby", meta: [{ label: "DATE", value: "27.02." }, { label: "SEAT", value: "8" }], code: "PF-0003" },
  { variant: "paper", kicker: "Balcony · Row 2", title: "Hrom a ticho", meta: [{ label: "DATE", value: "14.02." }, { label: "SEAT", value: "11" }], code: "PF-0004" },
  { variant: "sage", kicker: "Weekend pass", title: "Riverbank Folk Weekend", meta: [{ label: "DATE", value: "14.08." }], code: "PF-0011" },
  { variant: "surface", kicker: "Stalls · Row 9", title: "Neon Ballet", meta: [{ label: "DATE", value: "03.04." }, { label: "SEAT", value: "16" }], code: "PF-0012" },
  { variant: "forest", kicker: "Floor · Gate B", title: "Orchestra of Lights", meta: [{ label: "DATE", value: "17.04." }, { label: "GATE", value: "B" }], code: "PF-0007" },
];

const place = (t: Ticket, y = t.y, angle = t.angle) =>
  `translate3d(${t.x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%) perspective(900px) rotateX(${t.tipX.toFixed(2)}deg) rotateY(${t.tipY.toFixed(2)}deg) rotate(${angle.toFixed(2)}deg) scale(${t.scale.toFixed(3)})`;

// Where on its path a ticket is now
function heightAt(path: { at: number; y: number }[], at: number) {
  const next = path.findIndex((p) => p.at >= at);
  if (next < 1) return next === 0 ? path[0].y : path[path.length - 1].y;
  const [a, b] = [path[next - 1], path[next]];
  return a.y + ((b.y - a.y) * (at - a.at)) / (b.at - a.at);
}

// Tickets falling behind the page's content. All tuning numbers are in CONFIG, at the top of lib/ticketMotion.ts.
// One animation frame loop moves them by the time that passed. Ten times a second it hands the browser each
// ticket's next stretch of movement to play: writing them on every frame makes Chrome work out the
// whole page's layers again each time.
export function FallingTickets() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const main = document.getElementById("main");
    const footer = document.querySelector("footer");
    const root = layer.current;
    if (!root || !main || !footer) return;
    const elements = [...root.children] as HTMLElement[];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 48rem)");

    const env: Env = { width: 0, height: 0, edge: Infinity, wind: 0, random: Math.random };
    let tickets: Ticket[] = [];
    // What the browser is playing for each ticket
    let playing: ({ animation: Animation; path: { at: number; y: number }[]; start: number } | undefined)[] = [];
    let footerTop = Infinity;
    let frame = 0;
    let last = 0;
    let updated = 0;
    let lastScroll = 0;
    let wind = 0;
    let idle = 0;

    const scales = () => (desktop.matches ? CONFIG.scale.desktop : CONFIG.scale.mobile);

    const show = (i: number, now: number) => {
      const t = tickets[i];
      const { seconds, path } = predict(t, CONFIG.lookAhead, env);
      // Carry on from where the ticket is on the screen, never from above it
      const was = playing[i];
      const shown = was ? heightAt(was.path, (now - was.start) / 1000) : t.y;
      let y = shown > t.y && shown - t.y < 3 ? shown : t.y;
      let { angle } = t;
      const played: { at: number; y: number }[] = [];
      const frames = path.map(({ at, ticket }, k) => {
        if (k > 0) {
          y = Math.max(y, ticket.y);
          const turn = ticket.angle - angle;
          angle += turn - 360 * Math.round(turn / 360);
        }
        played.push({ at, y });
        return { transform: place(ticket, y, angle), offset: seconds > 0 ? at / seconds : 0 };
      });
      if (frames.length === 1) frames.push({ ...frames[0], offset: 1 });
      const animation = elements[i].animate(frames, { duration: Math.max(seconds, CONFIG.step) * 1000, fill: "forwards" });
      // Without this the browser may start it a frame late, which shows as a tiny stutter
      animation.startTime = now;
      was?.animation.cancel();
      playing[i] = { animation, path: played, start: now };
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const scroll = window.scrollY;
      if (last && now > last) {
        const dt = (now - last) / 1000;
        wind = blowWind(wind, (scroll - lastScroll) / dt, Math.min(dt, CONFIG.lookAhead));
        env.edge = footerTop - scroll;
        const elapsed = (now - updated) / 1000;
        if (elapsed >= CONFIG.update) {
          updated = now;
          // First catch up with what was on the screen, under the wind it was drawn with
          for (const t of tickets) advance(t, Math.min(elapsed, CONFIG.lookAhead), env, scales());
          env.wind = wind;
          tickets.forEach((_, i) => show(i, now));
        }
      } else {
        updated = now;
      }
      last = now;
      lastScroll = scroll;
    };

    const pause = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const play = () => {
      if (frame || document.hidden || reduced.matches) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };

    const clear = () => {
      playing.forEach((p) => p?.animation.cancel());
      playing = [];
      elements.forEach((el) => Object.assign(el.style, { transform: "" }));
    };

    // Reduced motion: the same tickets, spread out and never moved again
    const placeStill = () => {
      tickets.forEach((t, i) => {
        t.x = ((i + 0.5) / tickets.length) * env.width;
        t.y = env.height * (i % 2 ? 0.72 : 0.34);
        elements[i].style.transform = place(t);
      });
    };

    const start = () => {
      pause();
      clear();
      root.style.display = "";
      env.width = document.documentElement.clientWidth;
      env.height = window.innerHeight;
      env.wind = wind = 0;
      const count = desktop.matches ? CONFIG.count.desktop : CONFIG.count.mobile;
      tickets = scatter(env, count, scales());
      env.others = tickets;
      tickets.forEach((t, i) => (elements[i].style.transform = place(t)));
      if (!reduced.matches) root.animate([{ opacity: 0 }, {}], CONFIG.appear * 1000);
      if (reduced.matches) placeStill();
      else play();
    };

    // Nothing is painted until the page has loaded and has time to spare
    const whenIdle = () => {
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(start, { timeout: 500 });
      else start();
    };

    const onVisibility = () => (document.hidden ? pause() : tickets.length > 0 && play());
    const onResize = () => {
      const width = document.documentElement.clientWidth;
      for (const t of tickets) t.x *= width / env.width;
      env.width = width;
      env.height = window.innerHeight;
      if (reduced.matches) placeStill();
    };

    // Read only when the page's height changes, never while animating
    const sizes = new ResizeObserver(() => {
      footerTop = footer.getBoundingClientRect().top + window.scrollY;
    });
    sizes.observe(document.body);
    sizes.observe(main);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", onResize);
    reduced.addEventListener("change", start);
    desktop.addEventListener("change", start);
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });

    return () => {
      pause();
      clear();
      if (idle) window.cancelIdleCallback(idle);
      window.removeEventListener("load", whenIdle);
      sizes.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      reduced.removeEventListener("change", start);
      desktop.removeEventListener("change", start);
    };
  }, []);

  return (
    <div ref={layer} aria-hidden="true" data-falling-tickets="" style={{ display: "none", opacity: CONFIG.opacity }} className="pointer-events-none fixed inset-0 -z-10 select-none overflow-clip print:hidden">
      {designs.map((design, i) => (
        <div
          key={design.code}
          className={`absolute left-0 top-0 transition-none will-change-transform ${i < CONFIG.count.mobile ? "" : "hidden md:block"}`}
        >
          <Ticket3D {...design} width={CONFIG.width} />
        </div>
      ))}
    </div>
  );
}
