import { Clock, Mail, MessageSquareReply } from "lucide-react";
import { ContactForm } from "./ContactForm";
import { site } from "@/content/site";
import type { HomeContent } from "@/content/home";
import type { Locale } from "@/lib/i18n";

export function HelpDesk({ locale, c }: { locale: Locale; c: HomeContent["help"] }) {
  const details = [
    { Icon: Mail, label: c.emailLabel, value: <a href={`mailto:${site.helpDesk.email}`} className="text-forest underline-offset-4 hover:underline">{site.helpDesk.email}</a> },
    { Icon: Clock, label: c.hoursLabel, value: site.helpDesk.hours[locale] },
    { Icon: MessageSquareReply, label: c.responseLabel, value: site.helpDesk.responseTime[locale] },
  ];
  return (
    <section id="help" aria-labelledby="help-title" className="scroll-mt-[calc(var(--header-offset)+1rem)] pb-24 lg:pb-32">
      <div className="site-container">
        <div className="relative isolate grid grid-cols-1 gap-12 overflow-clip rounded-[24px] border border-line bg-surface/70 p-6 sm:p-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16 lg:p-14">
          <div aria-hidden className="dot-matrix absolute inset-0 -z-10 opacity-35" />
          <div aria-hidden className="grain absolute inset-0 -z-10 opacity-[0.1] mix-blend-multiply" />
          <div>
            <p className="label-mono text-stamp-ink">{c.kicker}</p>
            <h2 id="help-title" className="mt-3">
              {c.title}
            </h2>
            <p className="measure mt-4 text-muted">{c.lead}</p>
            <dl className="mt-8 space-y-5">
              {details.map(({ Icon, label, value }) => (
                <div key={label} className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-sage text-forest">
                    <Icon aria-hidden className="size-[18px]" />
                  </span>
                  <div>
                    <dt className="label-mono !text-[0.66rem] text-muted">{label}</dt>
                    <dd className="mt-0.5 text-ink">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
