import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqLd, organizationLd, websiteLd } from "@/lib/structuredData";
import { pageMetadata } from "@/lib/seo";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { getHomeContent } from "@/content/home";
import { venues } from "@/content/catalogue";
import { getDemoCatalogue } from "@/content/demoCatalogue.server";
import { Hero } from "@/components/sections/home/Hero";
import { EventRail } from "@/components/sections/home/EventRail";
import { PromiseSection } from "@/components/sections/home/PromiseSection";
import { BookingSteps } from "@/components/sections/home/BookingSteps";
import { VenuesLedger } from "@/components/sections/home/VenuesLedger";
import { Reviews } from "@/components/sections/home/Reviews";
import { Faq } from "@/components/sections/home/Faq";
import { HelpDesk } from "@/components/sections/home/HelpDesk";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Perforation } from "@/components/ui/Perforation";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const c = getHomeContent(locale);
  return pageMetadata(locale, "", { title: c.meta.title, description: c.meta.description, absoluteTitle: true });
}

export default async function HomePage() {
  const locale = await getLocale();
  const c = getHomeContent(locale);
  const catalogue = await getDemoCatalogue();
  const stepsEvent = catalogue.find((e) => e.eventId === 4) ?? catalogue[0];

  return (
    <>
      <JsonLd data={organizationLd()} />
      <JsonLd data={websiteLd(locale, c.meta.description)} />
      <JsonLd data={faqLd(c.faq.items)} />
      <Hero locale={locale} c={c.hero} catalogue={catalogue} />

      <section aria-labelledby="rail-title" className="pb-12 pt-4">
        <div className="site-container">
          <SectionHeading
            id="rail-title"
            kicker={c.rail.kicker}
            title={c.rail.title}
            lead={c.rail.lead}
            action={
              <Button href={`/${locale}/events`} variant="secondary" size="sm" arrow>
                {c.rail.seeAll}
              </Button>
            }
          />
        </div>
        <div className="mt-8">
          <EventRail initial={catalogue} prev={c.rail.prev} next={c.rail.next} label={c.rail.title} />
        </div>
      </section>

      <PromiseSection c={c.promise} />

      <BookingSteps c={c.steps} event={stepsEvent} locale={locale} m={getMessages(locale)} />

      <section id="venues" aria-labelledby="venues-title" className="scroll-mt-[calc(var(--header-offset)+1rem)] py-24 lg:py-32">
        <div className="site-container">
          <SectionHeading id="venues-title" kicker={c.venues.kicker} title={c.venues.title} lead={c.venues.lead} />
          <div className="mt-12">
            <VenuesLedger venues={venues} initial={catalogue} c={c.venues} />
          </div>
        </div>
      </section>

      <div className="site-container">
        <Perforation />
      </div>

      <Reviews c={c.reviews} />
      <Faq c={c.faq} />
      <HelpDesk c={c.help} />
    </>
  );
}
