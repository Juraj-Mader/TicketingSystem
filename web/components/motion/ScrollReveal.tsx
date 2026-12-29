"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  // Seconds to wait after the element comes into view, for stagger in lists
  delay?: number;
  as?: "div" | "li" | "section" | "article";
}

// One observer for the whole page
let observer: IntersectionObserver | null = null;
function getObserver() {
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        (entry.target as HTMLElement).dataset.reveal = "in";
        observer?.unobserve(entry.target);
      }
    }
  });
  return observer;
}

// Fades content in once, as it comes into view (the styles are in globals.css). The HTML arrives visible and
// only what is still below the screen gets hidden, so nothing depends on JavaScript to be readable.
export function ScrollReveal({ children, className, delay = 0, as: Tag = "div" }: ScrollRevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.reveal = "wait";
    const io = getObserver();
    io.observe(el);
    return () => {
      io.unobserve(el);
      delete el.dataset.reveal;
    };
  }, []);

  return (
    <Tag ref={ref as never} className={className} style={{ "--reveal-delay": `${delay}s` } as CSSProperties}>
      {children}
    </Tag>
  );
}
