"use client";

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  // Shifts this element's reveal later in the scroll, for stagger in lists (0–0.2)
  delay?: number;
  distance?: number;
  as?: "div" | "li" | "section" | "article";
}

// Fades and lifts content in as it scrolls into view, and back out when scrolled away: tied to the
// scroll position in both directions, never a one-off. Reduced motion: shown as is.
export function ScrollReveal({ children, className, delay = 0, distance = 28, as = "div" }: ScrollRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const start = Math.min(delay, 0.2);
  const progress = useSpring(useTransform(scrollYProgress, [start, start + 0.16], [0, 1], { clamp: true }), {
    stiffness: 140,
    damping: 26,
    mass: 0.4,
  });
  const opacity = useTransform(progress, [0, 1], [0, 1]);
  const y = useTransform(progress, [0, 1], [distance, 0]);

  const Tag = motion[as];
  if (reduce) {
    const Plain = as;
    return <Plain className={className}>{children}</Plain>;
  }
  return (
    <Tag ref={ref as never} className={className} style={{ opacity, y }}>
      {children}
    </Tag>
  );
}
