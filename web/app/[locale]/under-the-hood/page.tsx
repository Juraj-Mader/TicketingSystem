import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Bot, Container, Gauge, KeyRound, LockKeyhole, ScrollText, ShieldCheck, type LucideIcon } from "lucide-react";
import { FaGithub } from "react-icons/fa6";
import { getLocale } from "@/lib/locale";
import { getHoodContent } from "@/content/hood";
import { backendStack, webStack } from "@/content/hood/stack";
import { site } from "@/content/site";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button, ButtonRow } from "@/components/ui/Button";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { ArchitectureDiagram } from "@/components/sections/hood/ArchitectureDiagram";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getHoodContent(locale);
  return pageMetadata(locale, "/under-the-hood", { title: t.meta.title, description: t.meta.description });
}

const securityIcons: LucideIcon[] = [KeyRound, ShieldCheck, Bot, Gauge, LockKeyhole, ScrollText, Container];
const anchor = "scroll-mt-[calc(var(--header-offset)+1.5rem)]";
const methodTone: Record<string, string> = {
  GET: "bg-sage text-forest",
  POST: "bg-stamp text-surface",
  PUT: "bg-forest text-surface",
};

export default async function UnderTheHoodPage() {
  const locale = await getLocale();
  const t = getHoodContent(locale);

  return (
    <>
      <PageHeader kicker={t.intro.kicker} title={t.intro.title} lead={t.intro.lead}>
        <ButtonRow className="mt-8">
          <Button href={site.social.github} external arrow>
            <FaGithub aria-hidden className="size-4" />
            {t.intro.github}
          </Button>
          <Button href={`/${locale}/events`} variant="secondary">
            {t.cta.events}
          </Button>
        </ButtonRow>
        <dl className="mt-12 grid max-w-3xl grid-cols-2 gap-px overflow-clip rounded-[16px] border border-line bg-line sm:grid-cols-4">
          {t.intro.stats.map((stat) => (
            <div key={stat.label} className="bg-surface px-4 py-4">
              <dt className="sr-only">{stat.label}</dt>
              <dd>
                <span className="block font-display text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-forest">{stat.value}</span>
                <span className="mt-1.5 block text-sm text-muted">{stat.label}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="measure mt-5 text-sm text-muted">{t.intro.demoNote}</p>
      </PageHeader>

      {/* Architecture */}
      <section id="architecture" aria-labelledby="architecture-title" className={`site-container py-16 lg:py-24 ${anchor}`}>
        <SectionHeading id="architecture-title" kicker={t.architecture.kicker} title={t.architecture.title} lead={t.architecture.lead} />
        <div className="mt-10 rounded-[24px] border border-line bg-paper p-4 sm:p-8">
          <ArchitectureDiagram t={t.architecture} />
        </div>
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.architecture.captions.map((item, i) => (
            <ScrollReveal as="li" key={item.title} delay={i * 0.03} className="rounded-[16px] border border-line bg-surface p-5">
              <p className="font-mono text-sm font-bold text-forest">{item.title}</p>
              <p className="mt-2 text-[0.95rem] text-muted">{item.text}</p>
            </ScrollReveal>
          ))}
        </ul>
      </section>

      {/* Booking flow */}
      <section id="booking-flow" aria-labelledby="flow-title" className={`bg-surface py-16 lg:py-24 ${anchor}`}>
        <div className="site-container grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-20">
          <div className="lg:sticky lg:top-[calc(var(--header-offset)+2rem)] lg:self-start">
            <SectionHeading id="flow-title" kicker={t.flow.kicker} title={t.flow.title} />
          </div>
          <ol className="relative grid gap-0">
            {t.flow.steps.map((step, i) => (
              <ScrollReveal as="li" key={i} className="relative grid grid-cols-[3rem_minmax(0,1fr)] gap-4 pb-8 last:pb-0">
                {i < t.flow.steps.length - 1 && <span aria-hidden className="absolute bottom-0 left-6 top-12 border-l-2 border-dashed border-line" />}
                <span className="relative z-10 grid size-12 place-items-center rounded-full border border-line bg-paper font-mono text-sm font-bold text-stamp-ink">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="pt-3 text-[1.02rem] text-ink">{step}</p>
              </ScrollReveal>
            ))}
          </ol>
        </div>

        <div className="site-container mt-20">
          <h3 className="!text-[1.35rem]">{t.flow.failuresTitle}</h3>
          <div className="mt-6 overflow-x-auto rounded-[16px] border border-line">
            <table className="w-full min-w-[34rem] border-collapse bg-paper text-left text-[0.95rem]">
              <thead>
                <tr className="border-b border-line bg-sage/40">
                  <th scope="col" className="label-mono w-[34%] px-5 py-3 text-forest">
                    {t.flow.failureColumns.what}
                  </th>
                  <th scope="col" className="label-mono px-5 py-3 text-forest">
                    {t.flow.failureColumns.then}
                  </th>
                </tr>
              </thead>
              <tbody>
                {t.flow.failures.map((row) => (
                  <tr key={row.what} className="border-b border-line last:border-0">
                    <th scope="row" className="px-5 py-4 align-top font-medium text-forest">
                      {row.what}
                    </th>
                    <td className="px-5 py-4 text-muted">{row.then}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="security" aria-labelledby="security-title" className={`site-container py-16 lg:py-24 ${anchor}`}>
        <SectionHeading id="security-title" kicker={t.security.kicker} title={t.security.title} />
        <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {t.security.items.map((item, i) => {
            const Icon = securityIcons[i] ?? ShieldCheck;
            return (
              <ScrollReveal as="li" key={item.title} delay={(i % 3) * 0.03} className="flex gap-4 rounded-[16px] border border-line bg-surface p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-sage text-forest">
                  <Icon aria-hidden className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display font-bold text-forest">{item.title}</p>
                  <p className="mt-1.5 text-[0.95rem] text-muted">{item.text}</p>
                </div>
              </ScrollReveal>
            );
          })}
        </ul>
      </section>

      {/* API and errors */}
      <section id="api" aria-labelledby="api-title" className={`bg-forest py-16 text-sage lg:py-24 ${anchor}`}>
        <div className="site-container">
          <SectionHeading id="api-title" tone="light" kicker={t.api.kicker} title={t.api.title} lead={t.api.lead} />
          <h3 className="mt-12 !text-[1.15rem] !text-surface">{t.api.endpointsTitle}</h3>
          <div className="mt-4 overflow-x-auto rounded-[16px] border border-forest-800">
            <table className="w-full min-w-[44rem] border-collapse bg-forest-900/60 text-left text-[0.92rem]">
              <thead>
                <tr className="border-b border-forest-800">
                  {[t.api.columns.method, t.api.columns.path, t.api.columns.what, t.api.columns.role].map((h) => (
                    <th key={h} scope="col" className="label-mono px-4 py-3 text-sage/80">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.api.endpoints.map((row) => (
                  <tr key={row.method + row.path} className="border-b border-forest-800 last:border-0">
                    <td className="px-4 py-3">
                      <span className={`rounded-[6px] px-2 py-0.5 font-mono text-xs font-bold ${methodTone[row.method] ?? ""}`}>{row.method}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[0.82rem] text-surface">{row.path}</td>
                    <td className="px-4 py-3 text-sage">{row.what}</td>
                    <td className="px-4 py-3 font-mono text-xs text-sage/80">{row.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-12 !text-[1.15rem] !text-surface">{t.api.errorsTitle}</h3>
          <div className="mt-4 overflow-x-auto rounded-[16px] border border-forest-800">
            <table className="w-full min-w-[36rem] border-collapse bg-forest-900/60 text-left text-[0.92rem]">
              <thead>
                <tr className="border-b border-forest-800">
                  {[t.api.errorColumns.status, t.api.errorColumns.code, t.api.errorColumns.when].map((h) => (
                    <th key={h} scope="col" className="label-mono px-4 py-3 text-sage/80">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.api.errors.map((row) => (
                  <tr key={row.code} className="border-b border-forest-800 last:border-0">
                    <td className="px-4 py-3 font-mono font-bold text-stamp">{row.status}</td>
                    <td className="px-4 py-3 font-mono text-[0.82rem] text-surface">{row.code}</td>
                    <td className="px-4 py-3 text-sage">{row.when}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Tech stack */}
      <section aria-labelledby="stack-title" className="site-container py-16 lg:py-24">
        <SectionHeading id="stack-title" kicker={t.stack.kicker} title={t.stack.title} />
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {[
            { label: t.stack.backend, items: backendStack },
            { label: t.stack.web, items: webStack },
          ].map((group) => (
            <div key={group.label}>
              <h3 className="label-mono !text-[0.75rem] text-stamp-ink">{group.label}</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <li key={item} className="rounded-[10px] border border-line bg-surface px-3 py-1.5 font-mono text-[0.82rem] text-forest">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Trade-offs */}
      <section aria-labelledby="tradeoffs-title" className="bg-surface py-16 lg:py-24">
        <div className="site-container">
          <SectionHeading id="tradeoffs-title" kicker={t.tradeoffs.kicker} title={t.tradeoffs.title} />
          <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {t.tradeoffs.items.map((item, i) => (
              <ScrollReveal as="li" key={item.title} delay={(i % 3) * 0.03} className="rounded-[16px] border border-dashed border-line bg-paper p-5">
                <p className="font-display font-bold text-forest">{item.title}</p>
                <p className="mt-2 text-[0.95rem] text-muted">{item.text}</p>
              </ScrollReveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Read the code */}
      <section className="site-container py-16 lg:py-24">
        <div className="relative overflow-clip rounded-[24px] bg-forest px-6 py-12 text-center sm:px-12">
          <div aria-hidden className="dot-matrix absolute inset-0 opacity-15" />
          <h2 className="relative !text-surface">{t.cta.title}</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-sage">{t.cta.text}</p>
          <ButtonRow className="relative mt-8 justify-center">
            <Button href={site.social.github} external variant="light" arrow>
              <FaGithub aria-hidden className="size-4" />
              {t.cta.button}
            </Button>
          </ButtonRow>
        </div>
      </section>
    </>
  );
}
