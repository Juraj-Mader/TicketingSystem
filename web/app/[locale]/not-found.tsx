import { getLocale } from "@/lib/locale";
import { getLegalContent } from "@/content/legal";
import { Ticket3D } from "@/components/tickets/Ticket3D";
import { Button, ButtonRow } from "@/components/ui/Button";

// A jagged tear about halfway across the ticket
const tear =
  "52% 0, 49% 8%, 54% 17%, 48% 27%, 53% 37%, 47% 48%, 52% 58%, 48% 69%, 54% 79%, 49% 90%, 52% 100%";
const leftHalf = `polygon(0 0, ${tear}, 0 100%)`;
const rightHalf = `polygon(100% 0, ${tear}, 100% 100%)`;

export default async function NotFound() {
  const locale = await getLocale();
  const t = getLegalContent(locale).notFound;
  const ticket = {
    width: 380,
    kicker: t.code,
    title: "Admit none",
    meta: [
      { label: "ROW", value: "—" },
      { label: "SEAT", value: "—" },
    ],
    code: "PF-0404",
    variant: "paper" as const,
  };

  return (
    <section className="site-container grid grid-cols-1 min-h-[70vh] items-center gap-12 pb-24 pt-[calc(var(--header-offset)+3rem)] lg:grid-cols-2">
      <div>
        <p className="label-mono text-stamp-ink">{t.code}</p>
        <h1 className="mt-3 max-w-[16ch]">{t.title}</h1>
        <p className="measure mt-5 text-[1.05rem] text-muted">{t.text}</p>
        <ButtonRow className="mt-8">
          <Button href={`/${locale}`} arrow>
            {t.home}
          </Button>
          <Button href={`/${locale}/events`} variant="secondary">
            {t.events}
          </Button>
        </ButtonRow>
      </div>
      <div
        aria-hidden
        className="relative mx-auto h-[13rem] w-full max-w-[26rem] overflow-x-clip sm:h-[18rem] sm:overflow-visible"
      >
        {/* Scaled down on phones so the halves fit beside each other */}
        <div className="absolute inset-0 origin-top-left scale-[0.72] sm:scale-100">
          <div
            className="absolute left-0 top-6 origin-bottom-right -rotate-[9deg] drop-shadow-[0_18px_24px_rgba(20,35,25,.18)]"
            style={{ clipPath: leftHalf }}
          >
            <Ticket3D {...ticket} tilt={{ x: 8, y: -10, z: 0 }} />
          </div>
          <div
            className="absolute left-6 top-12 origin-bottom-left rotate-[7deg] drop-shadow-[0_18px_24px_rgba(20,35,25,.18)] sm:left-10"
            style={{ clipPath: rightHalf }}
          >
            <Ticket3D {...ticket} tilt={{ x: 8, y: -10, z: 0 }} />
          </div>
        </div>
      </div>
    </section>
  );
}
