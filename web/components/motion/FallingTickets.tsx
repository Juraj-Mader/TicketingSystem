"use client";

import { useEffect, useRef } from "react";
import { CONFIG, advance, evenOut, fit, type Env, type Ticket } from "@/lib/ticketMotion";
import { drawTicket, paintDesigns } from "./ticketPainter";

// Tickets falling behind the page's content. They belong to the page, not to the screen: they are spread over its whole
// height, scrolling just moves past them, and the ones out of view keep falling.
// All tuning numbers are in CONFIG, at the top of lib/ticketMotion.ts.
// They are drawn on one canvas, because an element per ticket slows down scrolling. The canvas is part of the page and
// a little taller than the screen, so scrolling moves it like the text; now and then it is put further along the page.
export function FallingTickets() {
  const layer = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const main = document.getElementById("main");
    const footer = document.querySelector("footer");
    const root = layer.current;
    const canvas = surface.current;
    const g = canvas?.getContext("2d");
    if (!root || !main || !footer || !canvas || !g) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 48rem)");

    const tickets: Ticket[] = [];
    const env: Env = { width: 0, height: 0, random: Math.random, others: tickets };
    // Which design each ticket has
    const designOf = new WeakMap<Ticket, number>();
    let made = 0;
    let sprites: HTMLCanvasElement[] = [];
    // The screen's height, not followed while a phone's address bar comes and goes
    let screen = 0;
    // Where the canvas starts on the page, its height, and its pixels per CSS pixel
    let top = 0;
    let tall = 0;
    let density = 1;
    let frame = 0;
    let last = 0;
    let evened = 0;
    let idle = 0;
    let stopped = false;

    const scales = () => (desktop.matches ? CONFIG.scale.desktop : CONFIG.scale.mobile);
    const perScreen = () => (desktop.matches ? CONFIG.count.desktop : CONFIG.count.mobile);

    // Where the canvas belongs for this scroll position. It stays put until half of its spare height is used up,
    // or an end of the page comes near.
    const wanted = () => {
      const spare = CONFIG.reach * screen;
      const ideal = Math.round(Math.max(0, Math.min(window.scrollY - spare, env.height - tall)));
      const atEnd = ideal === 0 || ideal === env.height - tall;
      return atEnd || Math.abs(ideal - top) > spare / 2 ? ideal : top;
    };

    const paint = () => {
      const next = wanted();
      if (next !== top) {
        top = next;
        canvas.style.transform = `translateY(${top}px)`;
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      for (const t of tickets) {
        const margin = CONFIG.width * t.scale;
        if (t.y < top - margin || t.y > top + tall + margin) continue;
        let design = designOf.get(t);
        if (design === undefined) designOf.set(t, (design = made++ % sprites.length));
        drawTicket(g, sprites[design], t, top, density);
      }
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!last) {
        last = evened = now;
        paint();
        return;
      }
      // On fast screens every second frame is enough, unless the canvas has to move on
      if (now - last < 1000 / CONFIG.fps - 3 && wanted() === top) return;
      const seconds = Math.min((now - last) / 1000, CONFIG.longest);
      last = now;
      if (now - evened >= CONFIG.update * 1000) {
        evenOut(tickets, Math.min((now - evened) / 1000, CONFIG.longest), env.height, screen, perScreen());
        evened = now;
      }
      for (const t of tickets) advance(t, seconds, env, scales());
      paint();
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

    const fitCanvas = () => {
      density = Math.min(window.devicePixelRatio || 1, CONFIG.density);
      tall = Math.ceil(screen * (1 + 2 * CONFIG.reach));
      canvas.width = Math.round(env.width * density);
      canvas.height = Math.round(tall * density);
      canvas.style.width = `${env.width}px`;
      canvas.style.height = `${tall}px`;
      sprites = paintDesigns(density);
    };

    // Matches the tickets to the page's height down to the footer, which clips them there
    const fitPage = () => {
      const from = env.height;
      env.height = Math.round(footer.getBoundingClientRect().top + window.scrollY);
      if (env.height === from) return;
      root.style.height = `${env.height}px`;
      fit(tickets, env, Math.max(1, Math.round((perScreen() * env.height) / screen)), scales(), from);
      if (!frame) paint();
    };

    const start = () => {
      if (stopped) return;
      pause();
      tickets.length = 0;
      root.style.display = "";
      env.width = document.documentElement.clientWidth;
      env.height = 0;
      screen = window.innerHeight;
      fitCanvas();
      fitPage();
      if (!reduced.matches) root.animate([{ opacity: 0 }, {}], CONFIG.appear * 1000);
      play();
    };

    // Nothing is painted until the page has loaded and has time to spare. The designs need the fonts.
    const begin = () => void document.fonts.ready.then(start);
    const whenIdle = () => {
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(begin, { timeout: 500 });
      else begin();
    };

    const onVisibility = () => (document.hidden ? pause() : tickets.length > 0 && play());
    const onResize = () => {
      const width = document.documentElement.clientWidth;
      if (!screen || width === env.width) return;
      for (const t of tickets) t.x *= width / env.width;
      env.width = width;
      screen = window.innerHeight;
      fitCanvas();
      paint();
    };
    // Reduced motion: the tickets stand still, so only a canvas that has to move on needs painting
    const onScroll = () => {
      if (!frame && screen && wanted() !== top) paint();
    };

    // Read only when the page's height changes, never while animating
    const sizes = new ResizeObserver(() => screen && fitPage());
    sizes.observe(document.body);
    sizes.observe(main);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    reduced.addEventListener("change", start);
    desktop.addEventListener("change", start);
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });

    return () => {
      stopped = true;
      pause();
      if (idle) window.cancelIdleCallback(idle);
      window.removeEventListener("load", whenIdle);
      sizes.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      reduced.removeEventListener("change", start);
      desktop.removeEventListener("change", start);
    };
  }, []);

  return (
    <div
      ref={layer}
      aria-hidden="true"
      data-falling-tickets=""
      style={{ display: "none", opacity: CONFIG.opacity }}
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 select-none overflow-clip print:hidden"
    >
      <canvas ref={surface} className="absolute left-0 top-0 max-w-none will-change-transform" />
    </div>
  );
}
