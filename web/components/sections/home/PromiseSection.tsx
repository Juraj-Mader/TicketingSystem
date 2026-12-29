import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { Ticket3D } from "@/components/tickets/Ticket3D";
import type { HomeContent } from "@/content/home";

export function PromiseSection({ c }: { c: HomeContent["promise"] }) {
  return (
    <section aria-labelledby="promise-title" className="relative isolate overflow-clip py-24 lg:py-32">
      <div className="site-container grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div>
          <ScrollReveal>
            <p className="label-mono text-stamp-ink">{c.kicker}</p>
            <h2 id="promise-title" className="mt-3 max-w-[18ch]">
              {c.title}
            </h2>
          </ScrollReveal>
          <div className="mt-8 space-y-5">
            {c.paragraphs.map((p, i) => (
              <ScrollReveal key={i} delay={0.03 * i}>
                <p className="measure text-[1.05rem]">{p}</p>
              </ScrollReveal>
            ))}
          </div>
          <ol className="mt-12 grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2">
            {c.points.map((point, i) => (
              <ScrollReveal as="li" key={point.title} delay={0.025 * i} className="border-t border-line pt-5">
                <span className="label-mono text-stamp-ink">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2">{point.title}</h3>
                <p className="mt-2 text-muted">{point.text}</p>
              </ScrollReveal>
            ))}
          </ol>
        </div>
        <div aria-hidden className="relative hidden lg:block">
          <ParallaxLayer drift={220} rotate={[-10, 6]} rotateX={[18, -12]} className="sticky top-1/3 -mr-40 ml-auto w-fit">
            <Ticket3D
              width={380}
              variant="surface"
              kicker="Seat 27 · Counted once"
              title="Danube Classic: All-Star Hockey Night"
              meta={[
                { label: "DATE", value: "23.01." },
                { label: "BLOCK", value: "C4" },
                { label: "SEAT", value: "27" },
              ]}
              code="PF-0002"
              tilt={{ x: 10, y: -30, z: 6 }}
            />
          </ParallaxLayer>
        </div>
      </div>
    </section>
  );
}
