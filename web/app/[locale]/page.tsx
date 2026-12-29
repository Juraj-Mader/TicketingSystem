import { getLocale } from "@/lib/locale";
import { Button, ButtonRow } from "@/components/ui/Button";
import { Ticket3D } from "@/components/tickets/Ticket3D";

// Replaced by the full home page in Task 4
export default async function HomePage() {
  const locale = await getLocale();
  return (
    <div className="site-container min-h-[150vh] pt-[calc(var(--header-offset)+3rem)]">
      <p className="label-mono text-stamp-ink">Perfora · {locale}</p>
      <h1>Your seat, counted exactly once.</h1>
      <ButtonRow className="mt-8">
        <Button href={`/${locale}/events`} arrow>
          Browse events
        </Button>
        <Button href={`/${locale}/under-the-hood`} variant="secondary">
          How it works
        </Button>
      </ButtonRow>
      <Ticket3D className="mt-12" kicker="Admit one · Row 14" title="Northbound Echoes" meta={[{ label: "DATE", value: "12.06." }, { label: "GATE", value: "B" }]} code="PF-0001" tilt={{ x: 12, y: -20, z: -6 }} />
    </div>
  );
}
