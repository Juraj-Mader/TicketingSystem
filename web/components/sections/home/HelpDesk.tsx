import { ContactForm } from "./ContactForm";
import type { HomeContent } from "@/content/home";

export function HelpDesk({ c }: { c: HomeContent["help"] }) {
  return (
    <section id="help" aria-labelledby="help-title" className="scroll-mt-[calc(var(--header-offset)+1rem)] pb-24 lg:pb-32">
      <div className="site-container">
        <div className="relative isolate grid grid-cols-1 gap-12 overflow-clip rounded-[24px] border border-line bg-surface/70 p-6 sm:p-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16 lg:p-14">
          <div aria-hidden className="dot-matrix absolute inset-0 -z-10 opacity-35" />
          <div aria-hidden className="grain absolute inset-0 -z-10 opacity-[0.1] mix-blend-multiply" />
          <div>
            <p className="label-mono text-stamp-ink">{c.kicker}</p>
            <h2 id="help-title" className="mt-3">
              {c.title}
            </h2>
            <p className="measure mt-4 text-muted">{c.lead}</p>
          </div>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
