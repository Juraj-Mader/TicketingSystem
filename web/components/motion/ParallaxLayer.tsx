"use client";

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";

interface ParallaxLayerProps {
  children: ReactNode;
  className?: string;
  // Pixels moved over the element's whole pass through the viewport (positive = drifts up)
  drift?: number;
  // Degrees of extra tilt over the pass: [from, to]
  rotate?: [number, number];
  rotateX?: [number, number];
}

// Moves and tilts decoration with the scroll position (both directions). Reduced motion: still.
export function ParallaxLayer({ children, className, drift = 80, rotate = [0, 0], rotateX = [0, 0] }: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.5 });
  const y = useTransform(smooth, [0, 1], [drift / 2, -drift / 2]);
  const r = useTransform(smooth, [0, 1], rotate);
  const rx = useTransform(smooth, [0, 1], rotateX);

  if (reduce) {
    return (
      <div ref={ref} className={className}>
        {children}
      </div>
    );
  }
  return (
    <motion.div ref={ref} className={className} style={{ y, rotate: r, rotateX: rx, transformPerspective: 900 }}>
      {children}
    </motion.div>
  );
}
