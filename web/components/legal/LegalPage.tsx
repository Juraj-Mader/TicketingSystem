import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { withOperator, type LegalContent } from "@/content/legal";
import { site } from "@/content/site";
import { fill, formatDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

type Doc = { title: string; lead: string; sections: { heading: string; body: string[] }[] };

const slug = (i: number) => `section-${i + 1}`;

// A legal document: header, date, contents, numbered sections, and optional extra blocks after them
export function LegalPage({ locale, legal, doc, kicker, children }: { locale: Locale; legal: LegalContent; doc: Doc; kicker: string; children?: ReactNode }) {
  const updated = formatDate(site.legalUpdated, locale, { day: "numeric", month: "long", year: "numeric" });
  return (
    <>
      <PageHeader kicker={kicker} title={doc.title} lead={doc.lead}>
        <p className="label-mono mt-6 text-muted">{fill(legal.updated, { date: updated })}</p>
      </PageHeader>
      <div className="site-container grid grid-cols-1 gap-12 pb-24 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-labelledby="toc-title" className="lg:sticky lg:top-[calc(var(--header-offset)+2rem)] lg:self-start">
          <p id="toc-title" className="label-mono text-stamp-ink">
            {legal.onThisPage}
          </p>
          <ol className="mt-3 grid gap-1.5 border-l border-line pl-4 text-sm">
            {doc.sections.map((section, i) => (
              <li key={section.heading}>
                <a href={`#${slug(i)}`} className="text-muted hover:text-forest hover:underline">
                  {section.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="measure min-w-0">
          <p className="rounded-[12px] border border-dashed border-line bg-surface px-4 py-3 text-sm text-muted">{legal.placeholderNote}</p>
          {doc.sections.map((section, i) => (
            <section key={section.heading} id={slug(i)} aria-labelledby={`${slug(i)}-title`} className="mt-10 scroll-mt-[calc(var(--header-offset)+1.5rem)]">
              <h2 id={`${slug(i)}-title`} className="!text-[1.3rem]">
                <span className="mr-3 font-mono text-[0.9rem] text-stamp-ink">{String(i + 1).padStart(2, "0")}</span>
                {section.heading}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="mt-4 text-[1.02rem] text-ink">
                  {withOperator(paragraph)}
                </p>
              ))}
            </section>
          ))}
          {children}
        </article>
      </div>
    </>
  );
}
