"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Ticket3D } from "@/components/tickets/Ticket3D";
import { Stamp } from "./Stamp";
import type { HomeContent } from "@/content/home";

type Step = HomeContent["steps"]["items"][number];

function StepTicket({ step, index, width }: { step: Step; index: number; width: number }) {
  const tone = index === 3 ? "confirmed" : "pending";
  return (
    <Ticket3D
      width={width}
      variant={index === 3 ? "surface" : index === 1 ? "sage" : "paper"}
      kicker={step.ticketKicker}
      title="Hrom a ticho"
      meta={[
        { label: "DATE", value: "14.02." },
        { label: "ROW", value: "6" },
        { label: "QTY", value: index >= 2 ? "2" : "–" },
      ]}
      code="PF-0004"
      stub={step.stamp ? <Stamp text={step.stamp} tone={tone} /> : undefined}
      tilt={{ x: 6, y: -14, z: -3 }}
    />
  );
}

// Four steps; on large screens the ticket stays in view and changes with the step being read
export function BookingSteps({ c }: { c: HomeContent["steps"] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  const reduce = useReducedMotion();

  useEffect(() => {
    // The step whose middle is nearest the viewport's middle is the active one (both scroll directions)
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const index = refs.current.indexOf(entry.target as HTMLLIElement);
            if (index >= 0) setActive(index);
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <section aria-labelledby="steps-title" className="relative bg-sage/45 py-24 lg:py-32">
      <div className="site-container">
        <p className="label-mono text-stamp-ink">{c.kicker}</p>
        <h2 id="steps-title" className="mt-3 max-w-[20ch]">
          {c.title}
        </h2>
        <div className="mt-12 grid grid-cols-1 gap-12 lg:mt-4 lg:grid-cols-2 lg:gap-20">
          <ol>
            {c.items.map((step, i) => (
              <li
                key={step.title}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                className="flex gap-5 py-8 lg:min-h-[62vh] lg:items-center lg:py-0"
              >
                <span
                  className={`grid size-11 shrink-0 place-items-center rounded-full border-2 font-mono text-sm font-bold transition-colors duration-500 ${
                    active === i ? "border-forest bg-forest text-surface" : "border-forest/30 text-forest"
                  }`}
                >
                  {i + 1}
                </span>
                <div className={`min-w-0 transition-opacity duration-500 lg:max-w-md ${active === i ? "opacity-100" : "lg:opacity-45"}`}>
                  <h3>{step.title}</h3>
                  <p className="mt-2 text-muted">{step.text}</p>
                  <div aria-hidden className="mt-6 overflow-clip lg:hidden">
                    <StepTicket step={step} index={i} width={260} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div aria-hidden className="hidden lg:block">
            <div className="sticky top-[calc(50vh-7rem)] flex justify-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={active}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 26, rotate: -3 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, rotate: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -20, rotate: 2 }}
                  transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 260, damping: 26 }}
                >
                  <StepTicket step={c.items[active]} index={active} width={420} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
