import type { CSSProperties, ReactNode } from "react";

interface ParallaxLayerProps {
  children: ReactNode;
  className?: string;
  // Pixels moved over the element's whole pass through the viewport (positive = drifts up)
  drift?: number;
  // Degrees of extra tilt over the pass: [from, to]
  rotate?: [number, number];
  rotateX?: [number, number];
}

// Moves and tilts decoration with the scroll position. It is a CSS scroll-driven animation (.parallax in
// globals.css), so no JavaScript runs while scrolling. Older browsers and reduced motion: still.
export function ParallaxLayer({ children, className = "", drift = 80, rotate = [0, 0], rotateX = [0, 0] }: ParallaxLayerProps) {
  const style = {
    "--drift": `${drift / 2}px`,
    "--r-from": `${rotate[0]}deg`,
    "--r-to": `${rotate[1]}deg`,
    "--rx-from": `${rotateX[0]}deg`,
    "--rx-to": `${rotateX[1]}deg`,
  } as CSSProperties;
  return (
    <div className={`parallax ${className}`} style={style}>
      {children}
    </div>
  );
}
