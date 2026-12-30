"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { hover } from "@/components/ui/hover";
import type { HomeContent } from "@/content/home";

// Small, modest review slider: equal slides, arrows, dots, swipe, autoplay that pauses on hover
export function Reviews({ c }: { c: HomeContent["reviews"] }) {
  const reduce = useReducedMotion();
  const [viewport, embla] = useEmblaCarousel(
    { loop: true, align: "start", duration: 28 },
    reduce ? [] : [Autoplay({ delay: 5500, stopOnMouseEnter: true, stopOnInteraction: false, stopOnFocusIn: true })],
  );
  const [selected, setSelected] = useState(0);
  const [snaps, setSnaps] = useState<number[]>([]);

  const onSelect = useCallback(() => {
    if (!embla) return;
    setSelected(embla.selectedScrollSnap());
    setSnaps(embla.scrollSnapList());
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    embla.on("select", onSelect).on("reInit", onSelect);
    // Embla reports its snaps only once it has measured the slides
    // eslint-disable-next-line react-hooks/set-state-in-effect
    onSelect();
    return () => {
      embla.off("select", onSelect).off("reInit", onSelect);
    };
  }, [embla, onSelect]);

  return (
    <section aria-labelledby="reviews-title" aria-roledescription="carousel" className="py-20 lg:py-24">
      <div className="site-container">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="label-mono text-stamp-ink">{c.kicker}</p>
            <h2 id="reviews-title" className="mt-2 !text-[clamp(1.25rem,2.4vw,1.75rem)]">
              {c.title}
            </h2>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => embla?.scrollPrev()} aria-label={c.prev} className={`grid size-9 place-items-center rounded-[10px] border border-line bg-surface text-forest ${hover.solid}`}>
              <ChevronLeft aria-hidden className="size-4" />
            </button>
            <button type="button" onClick={() => embla?.scrollNext()} aria-label={c.next} className={`grid size-9 place-items-center rounded-[10px] border border-line bg-surface text-forest ${hover.solid}`}>
              <ChevronRight aria-hidden className="size-4" />
            </button>
          </div>
        </div>
        <div ref={viewport} className="mt-6 overflow-hidden">
          <ul className="-ml-4 flex touch-pan-y">
            {c.items.map((review, i) => (
              <li key={i} aria-roledescription="slide" aria-label={`${i + 1} / ${c.items.length}`} className="min-w-0 shrink-0 grow-0 basis-full pl-4 sm:basis-1/2 lg:basis-1/3">
                <figure className="flex h-full flex-col rounded-[14px] border border-line bg-surface p-5">
                  <div className="flex gap-0.5" aria-label={`${review.rating} ${c.rating}`} role="img">
                    {Array.from({ length: 5 }, (_, s) => (
                      <Star key={s} aria-hidden className={`size-3.5 ${s < review.rating ? "fill-stamp text-stamp" : "text-line"}`} />
                    ))}
                  </div>
                  <blockquote className="mt-3 flex-1 text-[0.95rem] leading-relaxed text-ink">“{review.quote}”</blockquote>
                  <figcaption className="label-mono mt-4 !text-[0.66rem] text-muted">
                    {review.name} · {review.city}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-5 flex justify-center gap-1.5">
          {snaps.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => embla?.scrollTo(i)}
              aria-label={`${c.goTo} ${i + 1}`}
              aria-current={i === selected ? "true" : undefined}
              className="grid size-6 place-items-center"
            >
              <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === selected ? "w-5 bg-forest" : "w-1.5 bg-line"}`} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
