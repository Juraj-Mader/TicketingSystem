"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import type { HoodContent } from "@/content/hood";

const W = 150;
const H = 64;

type NodeProps = { x: number; y: number; title: string; sub: string; strong?: boolean; width?: number };

function Node({ x, y, title, sub, strong = false, width = W }: NodeProps) {
  return (
    <g>
      <rect x={x} y={y} width={width} height={H} rx={12} strokeWidth={1.5} className={strong ? "fill-forest stroke-forest" : "fill-surface stroke-line"} />
      <text x={x + width / 2} y={y + 28} textAnchor="middle" className={`font-mono text-[14px] font-bold ${strong ? "fill-surface" : "fill-forest"}`}>
        {title}
      </text>
      <text x={x + width / 2} y={y + 47} textAnchor="middle" className={`font-mono text-[11px] ${strong ? "fill-sage" : "fill-muted"}`}>
        {sub}
      </text>
    </g>
  );
}

function Label({ x, y, children, anchor = "middle", tone = "muted" }: { x: number; y: number; children: string; anchor?: "start" | "middle" | "end"; tone?: "muted" | "stamp" | "forest" }) {
  const fill = { muted: "fill-muted", stamp: "fill-stamp-ink", forest: "fill-forest" }[tone];
  return (
    <text x={x} y={y} textAnchor={anchor} className={`font-mono text-[11px] tracking-[0.04em] ${fill}`}>
      {children}
    </text>
  );
}

// A line that draws itself between two points of the scroll progress
function Wire({ d, progress, range, tone, dashed = false }: { d: string; progress: MotionValue<number>; range: [number, number]; tone: "stamp" | "forest" | "muted"; dashed?: boolean }) {
  const length = useTransform(progress, range, [0, 1], { clamp: true });
  const stroke = { stamp: "stroke-stamp", forest: "stroke-forest", muted: "stroke-muted/60" }[tone];
  return (
    <motion.path
      d={d}
      fill="none"
      strokeWidth={tone === "muted" ? 1.5 : 2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dashed ? "5 6" : undefined}
      className={stroke}
      style={dashed ? { opacity: length } : { pathLength: length }}
    />
  );
}

export function ArchitectureDiagram({ t }: { t: HoodContent["architecture"] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 55%"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  // Reduced motion: everything is drawn from the start
  const progress = useTransform(smooth, (v) => (reduce ? 1 : v));
  const n = t.nodes;

  return (
    <div ref={ref}>
      <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <svg viewBox="0 0 1040 460" role="img" aria-labelledby="arch-title arch-desc" className="h-auto w-full min-w-[760px]">
          <title id="arch-title">{t.title}</title>
          <desc id="arch-desc">{t.lead}</desc>

          {/* Kafka */}
          <rect x={400} y={360} width={620} height={84} rx={14} className="fill-sage/45 stroke-line" strokeWidth={1.5} strokeDasharray="2 5" />
          <Label x={416} y={384} anchor="start" tone="forest">
            KAFKA
          </Label>

          {/* Other calls */}
          <Wire d="M295 104 V200" progress={progress} range={[0.05, 0.2]} tone="muted" dashed />
          <Label x={303} y={157} anchor="start">
            JWKS
          </Label>
          <Wire d="M505 200 V72 H565" progress={progress} range={[0.25, 0.4]} tone="muted" dashed />
          <Label x={513} y={140} anchor="start">
            check
          </Label>
          <Wire d="M850 232 H900" progress={progress} range={[0.75, 0.9]} tone="muted" dashed />

          {/* The booking path */}
          <Wire d="M170 232 H220" progress={progress} range={[0, 0.1]} tone="stamp" />
          <Label x={195} y={222} tone="stamp">
            JWT
          </Label>
          <Wire d="M370 232 H430" progress={progress} range={[0.1, 0.22]} tone="stamp" />
          <Label x={400} y={222} tone="stamp">
            REST
          </Label>
          <Wire d="M530 264 V398 H750 V264" progress={progress} range={[0.22, 0.48]} tone="stamp" />
          <Label x={640} y={392} tone="stamp">
            booking-events
          </Label>
          <Wire d="M775 200 V72 H715" progress={progress} range={[0.48, 0.62]} tone="stamp" />
          <Label x={783} y={140} anchor="start" tone="stamp">
            reserve · once per id
          </Label>

          {/* The answer back */}
          <Wire d="M800 264 V426 H480 V264" progress={progress} range={[0.62, 0.88]} tone="forest" />
          <Label x={640} y={420} tone="forest">
            booking-results
          </Label>

          <Node x={20} y={200} title={n.website} sub="Next.js" />
          <Node x={220} y={40} title={n.keycloak} sub="OAuth2 · JWT" />
          <Node x={220} y={200} title={n.gateway} sub=":8090 · public" strong />
          <Node x={430} y={200} title={n.booking} sub="MySQL · booking" />
          <Node x={565} y={40} title={n.inventory} sub="MySQL · inventory" />
          <Node x={700} y={200} title={n.order} sub="MySQL · orders" />
          <Node x={900} y={200} width={128} title="DLT" sub="booking-events.DLT" />
        </svg>
      </div>
      <p className="mt-2 text-xs text-muted sm:hidden">{t.swipe}</p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="h-[3px] w-6 rounded-full bg-stamp" />
          {t.legendPath}
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="h-0 w-6 border-t-2 border-dashed border-muted/60" />
          {t.legendOther}
        </span>
      </div>
    </div>
  );
}
