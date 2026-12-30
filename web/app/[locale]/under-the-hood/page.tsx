import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { getHoodContent } from "@/content/hood";
import { backendStack, webStack } from "@/content/hood/stack";
import { site } from "@/content/site";
import { getLocale } from "@/lib/locale";
import { getMessages } from "@/lib/messages";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return pageMetadata(locale, "/under-the-hood", { title: getMessages(locale).house.rooms.built.title, description: getHoodContent(locale).meta.description });
}

function Part({ id, title, lead, children }: { id: string; title: string; lead?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-9 scroll-mt-6">
      <h2 id={`${id}-title`}>{title}</h2>
      {lead && <p className="mt-2">{lead}</p>}
      {children}
    </section>
  );
}

// Pairs of a short name and what it means
function Terms({ items, mono = false }: { items: { title: string; text: string }[]; mono?: boolean }) {
  return (
    <dl className="mt-3">
      {items.map((item) => (
        <div key={item.title} className="border-t-2 border-dashed border-tear py-2.5">
          <dt className={mono ? "font-mono text-[0.85rem] font-bold text-forest [overflow-wrap:anywhere]" : "font-semibold"}>{item.title}</dt>
          <dd className="text-[0.98rem] text-muted">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function UnderTheHoodPage() {
  const locale = await getLocale();
  const t = getHoodContent(locale);
  return (
    <>
      <h1>{getMessages(locale).house.rooms.built.title}</h1>
      <p className="mt-2">{t.intro.lead}</p>
      <p className="mt-3">{t.intro.demoNote}</p>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
        {t.intro.stats.map((stat) => (
          <li key={stat.label}>
            <b className="font-display text-forest">{stat.value}</b> {stat.label}
          </li>
        ))}
      </ul>
      <Button href={site.social.github} external className="mt-5">
        {t.intro.github}
      </Button>

      <Part id="architecture" title={t.architecture.title} lead={t.architecture.lead}>
        <Terms items={t.architecture.captions} mono />
      </Part>
      <Part id="booking-flow" title={t.flow.title}>
        <ol className="mt-3 grid list-decimal gap-2 pl-6 marker:font-semibold marker:text-stamp-deep">
          {t.flow.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <h3 className="mt-6">{t.flow.failuresTitle}</h3>
        <Terms items={t.flow.failures.map((row) => ({ title: row.what, text: row.then }))} />
      </Part>
      <Part id="security" title={t.security.title}>
        <Terms items={t.security.items} />
      </Part>
      <Part id="api" title={t.api.title} lead={t.api.lead}>
        <h3 className="mt-5">{t.api.endpointsTitle}</h3>
        <Terms mono items={t.api.endpoints.map((row) => ({ title: `${row.method} ${row.path}`, text: `${row.what} (${row.role})` }))} />
        <h3 className="mt-5">{t.api.errorsTitle}</h3>
        <Terms mono items={t.api.errors.map((row) => ({ title: `${row.status} ${row.code}`, text: row.when }))} />
      </Part>
      <Part id="stack" title={t.stack.title}>
        <p className="mt-2">
          <b className="font-semibold">{t.stack.backend}:</b> {backendStack.join(", ")}.
        </p>
        <p className="mt-2">
          <b className="font-semibold">{t.stack.web}:</b> {webStack.join(", ")}.
        </p>
      </Part>
      <Part id="tradeoffs" title={t.tradeoffs.title}>
        <Terms items={t.tradeoffs.items} />
      </Part>
    </>
  );
}
