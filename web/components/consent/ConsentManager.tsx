"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Cookie, X } from "lucide-react";
import { Analytics } from "@vercel/analytics/next";
import { hover } from "@/components/ui/hover";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/components/providers/I18nProvider";
import { OPEN_CONSENT, type ConsentChoices } from "@/lib/consent";
import { saveConsent, useConsent } from "@/lib/useConsent";
import { storage, type StorageCategory } from "@/content/storage";

const categories: StorageCategory[] = ["necessary", "analytics", "media"];

// The cookie banner, the preferences dialog, and the optional scripts they allow
export function ConsentManager() {
  const { locale, m } = useI18n();
  const t = m.consent;
  const reduce = useReducedMotion();
  const { ready, answered, consent } = useConsent();
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [draft, setDraft] = useState<ConsentChoices>(consent);
  const dialog = useRef<HTMLDialogElement>(null);

  // The footer's Cookie settings button
  useEffect(() => {
    const open = () => {
      setDraft(consent);
      setPrefsOpen(true);
    };
    window.addEventListener(OPEN_CONSENT, open);
    return () => window.removeEventListener(OPEN_CONSENT, open);
  }, [consent]);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (prefsOpen && !el.open) el.showModal();
    if (!prefsOpen && el.open) el.close();
  }, [prefsOpen]);

  function choose(choices: ConsentChoices) {
    saveConsent(choices);
    setPrefsOpen(false);
  }

  const showBanner = ready && !answered && !prefsOpen;

  return (
    <>
      {ready && consent.analytics && <Analytics />}

      <AnimatePresence>
        {showBanner && (
          <motion.section
            key="banner"
            role="region"
            aria-labelledby="consent-title"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 40 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 40 }}
            transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 320, damping: 32 }}
            className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl rounded-[20px] border border-line bg-surface/95 p-5 shadow-[0_30px_70px_-30px_rgba(20,35,25,.55)] backdrop-blur-md sm:inset-x-6 sm:bottom-6 sm:p-6"
          >
            <div className="flex gap-4">
              <span aria-hidden className="hidden size-11 shrink-0 place-items-center rounded-[12px] bg-sage text-forest sm:grid">
                <Cookie className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 id="consent-title" className="!text-[1.1rem]">
                  {t.title}
                </h2>
                <p className="mt-2 text-[0.92rem] text-muted">{t.text}</p>
                <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
                  <Link href={`/${locale}/cookies`} className="font-medium text-forest underline-offset-2 hover:underline">
                    {m.footer.cookies}
                  </Link>
                  <Link href={`/${locale}/privacy`} className="font-medium text-forest underline-offset-2 hover:underline">
                    {m.footer.privacy}
                  </Link>
                </p>
              </div>
            </div>
            {/* Accept and reject carry the same weight */}
            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              <Button size="sm" onClick={() => choose({ analytics: true, media: true })}>
                {t.acceptAll}
              </Button>
              <Button size="sm" onClick={() => choose({ analytics: false, media: false })}>
                {t.rejectAll}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setDraft(consent);
                  setPrefsOpen(true);
                }}
              >
                {t.customize}
              </Button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <dialog
        ref={dialog}
        onClose={() => setPrefsOpen(false)}
        onClick={(e) => {
          if (e.target === dialog.current) setPrefsOpen(false);
        }}
        aria-labelledby="prefs-title"
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100vw-1.5rem))] overflow-visible bg-transparent p-0 backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
      >
        {prefsOpen && (
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 360, damping: 32 }}
            className="relative flex max-h-[calc(100dvh-2rem)] flex-col rounded-[20px] border border-line bg-surface shadow-[0_40px_80px_-30px_rgba(20,35,25,.5)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-line p-5 sm:p-6">
              <div>
                <h2 id="prefs-title" className="!text-[1.25rem]">
                  {t.prefsTitle}
                </h2>
                <p className="mt-2 text-[0.92rem] text-muted">{t.prefsText}</p>
              </div>
              <button type="button" onClick={() => setPrefsOpen(false)} aria-label={t.close} className={`grid size-9 shrink-0 place-items-center rounded-[10px] text-forest ${hover.quiet}`}>
                <X aria-hidden className="size-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6">
              <ul className="grid gap-3">
                {categories.map((category) => {
                  const fixed = category === "necessary";
                  const on = fixed || draft[category as keyof ConsentChoices];
                  const id = `consent-${category}`;
                  return (
                    <li key={category} className="rounded-[14px] border border-line bg-paper p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <label htmlFor={id} className="font-display font-bold text-forest">
                            {t.categories[category].title}
                          </label>
                          <p id={`${id}-text`} className="mt-1 text-sm text-muted">
                            {t.categories[category].text}
                          </p>
                        </div>
                        {fixed ? (
                          <span className="label-mono shrink-0 pt-1 !text-[0.62rem] text-forest">{t.always}</span>
                        ) : (
                          <button
                            id={id}
                            type="button"
                            role="switch"
                            aria-checked={on}
                            aria-describedby={`${id}-text`}
                            onClick={() => setDraft((d) => ({ ...d, [category]: !d[category as keyof ConsentChoices] }))}
                            className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-forest" : "bg-line"}`}
                          >
                            <span className={`absolute top-1 size-5 rounded-full bg-surface shadow transition-[left] duration-200 ${on ? "left-6" : "left-1"}`} />
                          </button>
                        )}
                      </div>
                      <details className="group mt-3">
                        <summary className="cursor-pointer text-sm font-medium text-forest marker:text-muted">{t.details}</summary>
                        <StorageTable category={category} />
                      </details>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="grid gap-2 border-t border-line p-5 sm:grid-cols-3 sm:p-6">
              <Button size="sm" variant="secondary" onClick={() => choose({ analytics: false, media: false })}>
                {t.rejectAll}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => choose(draft)}>
                {t.save}
              </Button>
              <Button size="sm" onClick={() => choose({ analytics: true, media: true })}>
                {t.acceptAll}
              </Button>
            </div>
          </motion.div>
        )}
      </dialog>
    </>
  );
}

// The rows for one category: also used on the cookie policy page
export function StorageTable({ category }: { category: StorageCategory }) {
  const { locale, m } = useI18n();
  const t = m.consent;
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[30rem] border-collapse text-left text-[0.82rem]">
        <thead>
          <tr className="border-b border-line">
            {[t.columns.name, t.columns.provider, t.columns.purpose, t.columns.duration].map((h) => (
              <th key={h} scope="col" className="label-mono py-2 pr-3 !text-[0.6rem] text-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {storage[category].map((row) => (
            <tr key={row.name} className="border-b border-line/70 align-top last:border-0">
              <th scope="row" className="py-2 pr-3 font-normal">
                <span className="block font-mono text-forest">{row.name}</span>
                <span className="text-xs text-muted">{t.kinds[row.kind]}</span>
              </th>
              <td className="py-2 pr-3 text-ink">{row.provider}</td>
              <td className="py-2 pr-3 text-ink">{row.purpose[locale]}</td>
              <td className="py-2 text-muted">{row.duration[locale]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
