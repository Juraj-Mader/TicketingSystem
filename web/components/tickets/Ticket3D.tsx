import type { CSSProperties, ReactNode } from "react";

export type TicketVariant = "surface" | "sage" | "forest" | "stamp" | "paper";

export interface Ticket3DProps {
  kicker: string;
  title: string;
  meta?: { label: string; value: string }[];
  code?: string;
  variant?: TicketVariant;
  // Width in px; everything inside scales with it
  width?: number;
  tilt?: { x?: number; y?: number; z?: number };
  // Shown in the stub instead of the barcode (for example a status stamp)
  stub?: ReactNode;
  className?: string;
  style?: CSSProperties;
  decorative?: boolean;
}

const faces: Record<TicketVariant, { face: string; band: string; title: string; text: string; muted: string; bar: string }> = {
  surface: { face: "bg-surface", band: "bg-stamp", title: "text-forest", text: "text-ink", muted: "text-muted", bar: "text-ink" },
  paper: { face: "bg-paper", band: "bg-forest", title: "text-forest", text: "text-ink", muted: "text-muted", bar: "text-ink" },
  sage: { face: "bg-sage", band: "bg-forest", title: "text-forest", text: "text-ink", muted: "text-muted", bar: "text-forest" },
  forest: { face: "bg-forest", band: "bg-stamp", title: "text-surface", text: "text-sage", muted: "text-sage/75", bar: "text-surface" },
  stamp: { face: "bg-stamp", band: "bg-forest", title: "text-surface", text: "text-surface", muted: "text-surface/80", bar: "text-surface" },
};

// A paper ticket built in CSS: stub notches, tear line, colour band, mono details and a barcode.
// Decorative copies are aria-hidden; the parent clips it (overflow: clip) so it never adds horizontal scroll.
export function Ticket3D({
  kicker,
  title,
  meta = [],
  code,
  variant = "surface",
  width = 300,
  tilt,
  stub,
  className = "",
  style,
  decorative = true,
}: Ticket3DProps) {
  const f = faces[variant];
  const transform = tilt
    ? `perspective(900px) rotateX(${tilt.x ?? 0}deg) rotateY(${tilt.y ?? 0}deg) rotateZ(${tilt.z ?? 0}deg)`
    : undefined;

  return (
    <div
      aria-hidden={decorative || undefined}
      className={`[filter:drop-shadow(0_18px_22px_rgba(20,35,25,.22))_drop-shadow(0_3px_4px_rgba(20,35,25,.15))] ${className}`}
      style={{ width, fontSize: width / 18, transform, ...style }}
    >
      <div className={`ticket-shape ${f.face} ${f.text} aspect-[2.05/1] w-full overflow-hidden`}>
        <span className={`absolute inset-y-0 left-0 w-[0.65em] ${f.band}`} />
        <div className="absolute left-[1.5em] right-[31%] top-[1em] flex h-[calc(100%-2em)] flex-col">
          <span className={`font-mono text-[0.5em] font-medium uppercase tracking-[0.14em] [font-stretch:87.5%] ${f.muted}`}>
            {kicker}
          </span>
          <strong
            className={`mt-[0.35em] line-clamp-2 font-display text-[0.95em] font-extrabold leading-[1.08] tracking-[-0.03em] ${f.title}`}
          >
            {title}
          </strong>
          <div className="mt-auto flex gap-[0.9em] font-mono text-[0.52em] leading-[1.3]">
            {meta.map((item) => (
              <span key={item.label} className="min-w-0">
                <em className={`block text-[0.8em] not-italic tracking-[0.12em] ${f.muted}`}>{item.label}</em>
                <span className="block truncate font-semibold">{item.value}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="absolute right-[0.9em] top-[1.1em] bottom-[1.1em] flex w-[19%] flex-col items-center justify-between">
          {stub ?? (
            <>
              <span className={`block h-[72%] w-full opacity-80 [background:repeating-linear-gradient(90deg,currentColor_0_2px,transparent_2px_4px,currentColor_4px_5px,transparent_5px_8px,currentColor_8px_11px,transparent_11px_13px)] ${f.bar}`} />
              {code && (
                <span className={`font-mono text-[0.42em] tracking-[0.1em] [font-stretch:87.5%] ${f.muted}`}>{code}</span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
