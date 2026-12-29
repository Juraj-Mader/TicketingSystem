"use client";

import { useId, useState } from "react";
import { Plus } from "lucide-react";
import type { HomeContent } from "@/content/home";

function Item({ q, a, defaultOpen }: { q: string; a: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  const id = useId();
  return (
    <li className="border-b border-line">
      <h3 className="!text-base !font-semibold !tracking-normal">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="group/faq flex w-full items-start justify-between gap-6 py-5 text-left font-sans text-[1.05rem] text-forest"
        >
          <span>{q}</span>
          <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border transition-[transform,background-color,color,border-color] duration-300 ease-[var(--ease-print)] ${open ? "rotate-45 border-forest bg-forest text-surface" : "border-line text-forest group-hover/faq:border-forest"}`}>
            <Plus aria-hidden className="size-4" />
          </span>
        </button>
      </h3>
      <div id={id} role="region" className={`grid transition-[grid-template-rows] duration-500 ease-[var(--ease-print)] ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden" inert={!open}>
          <p className="measure pb-6 text-muted">{a}</p>
        </div>
      </div>
    </li>
  );
}

export function Faq({ c }: { c: HomeContent["faq"] }) {
  return (
    <section aria-labelledby="faq-title" className="py-24 lg:py-28">
      <div className="site-container grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <div>
          <p className="label-mono text-stamp-ink">{c.kicker}</p>
          <h2 id="faq-title" className="mt-3">
            {c.title}
          </h2>
        </div>
        <ul className="border-t border-forest">
          {c.items.map((item, i) => (
            <Item key={item.q} q={item.q} a={item.a} defaultOpen={i === 0} />
          ))}
        </ul>
      </div>
    </section>
  );
}
