import { Check } from "lucide-react";
import { Button, ButtonRow } from "@/components/ui/Button";
import { Ticket3D } from "@/components/tickets/Ticket3D";
import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { NextEventBadge } from "./NextEventBadge";
import type { HomeContent } from "@/content/home";
import type { Locale } from "@/lib/i18n";
import type { EventInventory } from "@/lib/api/types";

export function Hero({ locale, c, catalogue }: { locale: Locale; c: HomeContent["hero"]; catalogue: EventInventory[] }) {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-clip">
      {/* Texture: dot matrix, a sage glow and fine grain */}
      <div aria-hidden className="dot-matrix absolute inset-0 -z-20 opacity-60 [mask-image:linear-gradient(to_bottom,#000_60%,transparent)]" />
      <div aria-hidden className="absolute -right-40 -top-32 -z-20 size-[46rem] rounded-full bg-[radial-gradient(circle,var(--color-sage)_0%,transparent_65%)]" />
      <div aria-hidden className="grain absolute inset-0 -z-10 opacity-[0.18] mix-blend-multiply" />

      <div className="site-container relative grid grid-cols-1 min-h-[min(86svh,820px)] items-center gap-10 pb-16 pt-[calc(var(--header-offset)+2.5rem)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:pb-24">
        <div className="relative z-10 max-w-[40rem]">
          <p className="label-mono animate-rise text-stamp-ink">{c.kicker}</p>
          <h1 id="hero-title" className="mt-4 animate-rise [animation-delay:80ms]">
            {c.title}
          </h1>
          <p className="measure mt-6 animate-rise text-[1.08rem] text-muted [animation-delay:160ms]">{c.lead}</p>
          <ButtonRow className="mt-8 animate-rise [animation-delay:240ms]">
            <Button href={`/${locale}/events`} arrow>
              {c.primary}
            </Button>
            <Button href={`/${locale}/under-the-hood`} variant="secondary">
              {c.secondary}
            </Button>
          </ButtonRow>
          <div className="mt-10 flex animate-rise flex-col gap-4 [animation-delay:320ms] sm:flex-row sm:flex-wrap sm:items-center">
            <NextEventBadge initial={catalogue} label={c.nextEvent} seatsLeft={c.seatsLeft} />
            <ul className="space-y-1.5 text-sm text-muted">
              {[c.cap, c.cities].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check aria-hidden className="size-4 shrink-0 text-forest" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Tickets, cut off by the right edge */}
        <div aria-hidden className="relative h-[17rem] sm:h-[20rem] lg:h-full lg:min-h-[30rem]">
          <ParallaxLayer drift={120} rotate={[-6, 4]} className="absolute -right-28 top-2 sm:-right-16 lg:-right-36 lg:top-[8%]">
            <div className="animate-ticket-in [animation-delay:300ms]">
              <Ticket3D
                width={360}
                kicker="Admit one · Row 14"
                title="Northbound Echoes"
                meta={[
                  { label: "DATE", value: "12.06." },
                  { label: "GATE", value: "B" },
                  { label: "SEAT", value: "27" },
                ]}
                code="PF-0001"
                tilt={{ x: 16, y: -28, z: -10 }}
              />
            </div>
          </ParallaxLayer>
          <ParallaxLayer drift={200} rotate={[8, -4]} className="absolute -right-24 top-[9.5rem] sm:top-[11rem] lg:-right-10 lg:top-[52%]">
            <div className="animate-ticket-in [animation-delay:480ms]">
              <Ticket3D
                width={290}
                variant="sage"
                kicker="Standing · Zone C"
                title="Lucerna Late Session"
                meta={[
                  { label: "DATE", value: "06.02." },
                  { label: "GATE", value: "A" },
                ]}
                code="PF-0010"
                tilt={{ x: -10, y: 22, z: 9 }}
              />
            </div>
          </ParallaxLayer>
          <ParallaxLayer drift={70} rotate={[-3, 6]} className="absolute left-0 top-[34%] hidden xl:block">
            <div className="animate-ticket-in [animation-delay:620ms]">
              <Ticket3D
                width={210}
                variant="forest"
                kicker="Press · Pit"
                title="Velvet Static"
                meta={[{ label: "DATE", value: "05.03." }]}
                code="PF-0006"
                tilt={{ x: 8, y: 18, z: -14 }}
              />
            </div>
          </ParallaxLayer>
        </div>
      </div>
    </section>
  );
}
