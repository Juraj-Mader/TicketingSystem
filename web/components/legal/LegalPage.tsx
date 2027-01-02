import type { ReactNode } from "react";
import Link from "next/link";
import { withOperator, type LegalContent } from "@/content/legal";
import { site } from "@/content/site";
import { fill, formatDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";

const documents = ["privacy", "cookies", "terms"] as const;

// The foyer's three documents: links between them, the date, the sections, and optional extra blocks after them
export function LegalPage({ locale, legal, name, children }: { locale: Locale; legal: LegalContent; name: (typeof documents)[number]; children?: ReactNode }) {
  const m = getMessages(locale);
  const doc = legal[name];
  const updated = formatDate(site.legalUpdated, locale, { day: "numeric", month: "long", year: "numeric" });
  return (
    <>
      <nav aria-label={m.house.rooms.foyer.title} className="mb-6 flex flex-wrap gap-2">
        {documents.map((other) => (
          <Link
            key={other}
            href={`/${locale}/${other}`}
            aria-current={other === name ? "page" : undefined}
            className={`border-[1.5px] border-forest px-3 py-1.5 text-[0.95rem] font-semibold leading-snug ${other === name ? "bg-forest text-paper" : "text-forest hover:bg-[#dcd0a8]"}`}
          >
            {m.footer[other]}
          </Link>
        ))}
      </nav>
      <h1>{doc.title}</h1>
      <p className="mt-2">{doc.lead}</p>
      <p className="mt-3 text-sm text-muted">
        {fill(legal.updated, { date: updated })}. {legal.fictionalNote}
      </p>
      {doc.sections.map((section) => (
        <section key={section.heading} className="mt-7">
          <h2>{section.heading}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph.slice(0, 40)} className="mt-2">
              {withOperator(paragraph)}
            </p>
          ))}
        </section>
      ))}
      {children}
    </>
  );
}
