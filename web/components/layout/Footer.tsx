import Link from "next/link";
import { cacheLife } from "next/cache";
import { Logo } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { CookieSettingsButton } from "./CookieSettingsButton";
import { SocialIcons } from "@/components/ui/SocialIcons";
import { Ticket3D } from "@/components/tickets/Ticket3D";
import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { site } from "@/content/site";
import { eventCategories } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";

// The year is read when the page is rendered and cached for a day
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

const linkClass = "text-sage/85 transition-colors hover:text-surface focus-visible:text-surface";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="label-mono !text-[0.7rem] text-sage/70">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-[0.95rem]">{children}</ul>
    </div>
  );
}

export async function Footer({ locale, m }: { locale: Locale; m: Messages }) {
  const year = await currentYear();
  const hood = `/${locale}/under-the-hood`;

  return (
    <footer className="relative isolate overflow-clip bg-forest text-sage">
      {/* A ticket peeking in from the right edge */}
      <ParallaxLayer drift={60} rotate={[-4, 4]} className="pointer-events-none absolute -right-24 bottom-28 -z-10 hidden md:block lg:bottom-36">
        <Ticket3D
          variant="sage"
          width={300}
          kicker={m.footer.underTheHood}
          title="Admit one"
          meta={[
            { label: "ROW", value: "14" },
            { label: "SEAT", value: "27" },
          ]}
          code="PF-0001"
          tilt={{ x: 10, y: -24, z: -12 }}
          className="opacity-90"
        />
      </ParallaxLayer>

      <div className="site-gutter relative pb-8 pt-16 lg:pt-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))] lg:gap-8">
          <div className="max-w-sm">
            <Logo locale={locale} tone="light" />
            <p className="mt-5 text-[0.95rem] leading-relaxed text-sage/85">{m.footer.summary}</p>
            <p className="mt-5 text-[0.95rem]">
              <span className="label-mono !text-[0.7rem] text-sage/70">{m.footer.contact}</span>
              <br />
              <a href={`mailto:${site.operator.email}`} className={linkClass}>
                {site.operator.email}
              </a>
            </p>
            <SocialIcons m={m} tone="light" className="-ml-2 mt-5 flex-wrap" />
          </div>

          <Column title={m.footer.explore}>
            <li><Link className={linkClass} href={`/${locale}`}>{m.nav.home}</Link></li>
            <li><Link className={linkClass} href={`/${locale}/events`}>{m.nav.events}</Link></li>
            <li><Link className={linkClass} href={`/${locale}#venues`}>{m.nav.venues}</Link></li>
            <li><Link className={linkClass} href={`/${locale}/my-tickets`}>{m.nav.myTickets}</Link></li>
          </Column>

          <Column title={m.footer.categories}>
            {eventCategories.map((c) => (
              <li key={c}>
                <Link className={linkClass} href={`/${locale}/events?category=${c}`}>
                  {m.categories[c].title}
                </Link>
              </li>
            ))}
          </Column>

          <Column title={m.footer.underTheHood}>
            <li><Link className={linkClass} href={`${hood}#architecture`}>{m.hood.architecture.title}</Link></li>
            <li><Link className={linkClass} href={`${hood}#booking-flow`}>{m.hood.flow.title}</Link></li>
            <li><Link className={linkClass} href={`${hood}#security`}>{m.hood.security.title}</Link></li>
            <li><Link className={linkClass} href={`${hood}#api`}>{m.hood.api.title}</Link></li>
            <li>
              <a className={linkClass} href={site.social.github} target="_blank" rel="noopener noreferrer">
                {m.footer.sourceCode} ↗
              </a>
            </li>
          </Column>

          <Column title={m.footer.legal}>
            <li><Link className={linkClass} href={`/${locale}/privacy`}>{m.footer.privacy}</Link></li>
            <li><Link className={linkClass} href={`/${locale}/cookies`}>{m.footer.cookies}</Link></li>
            <li><Link className={linkClass} href={`/${locale}/terms`}>{m.footer.terms}</Link></li>
            <li>
              <CookieSettingsButton label={m.footer.cookieSettings} className={`${linkClass} text-left underline decoration-sage/40 underline-offset-4`} />
            </li>
          </Column>
        </div>

        {/* Oversized outlined wordmark, clipped by the footer */}
        <ParallaxLayer drift={40} className="pointer-events-none -mx-6 mt-16 select-none lg:mt-20">
          <p
            aria-hidden
            className="whitespace-nowrap text-center font-display text-[clamp(4.5rem,20vw,18rem)] font-extrabold leading-[0.8] tracking-[-0.04em] text-transparent [-webkit-text-stroke:1.5px_rgba(220,230,215,0.2)]"
          >
            PERFORA
          </p>
        </ParallaxLayer>

        <div className="mt-8 flex flex-col gap-4 border-t border-forest-800 pt-6 text-sm text-sage/75 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {site.name}. {m.footer.rights}
          </p>
          <p className="flex items-center gap-2">
            <span aria-hidden className="size-1.5 rounded-full bg-stamp" />
            {m.demo.strip}
          </p>
          <LanguageSwitcher tone="light" />
        </div>
      </div>
    </footer>
  );
}
