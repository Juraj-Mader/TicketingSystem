"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { Check, LoaderCircle } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { Button } from "@/components/ui/Button";
import { contactErrors, contactTopics, type ContactData, type ContactErrorKey } from "@/lib/contact";

type Field = keyof ContactData;
type Status = "idle" | "sending" | "sent";
type FormError = "captcha" | "rateLimited" | "generic" | null;

// Without a real key, development uses Cloudflare's always-passing test key. Production shows no check
// and can't send, because the server refuses unchecked messages.
const SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || (process.env.NODE_ENV === "production" ? "" : "1x00000000000000000000AA");

const inputClass =
  "mt-1.5 block w-full rounded-[10px] border border-line bg-surface px-3.5 py-3 text-ink shadow-[inset_0_1px_2px_rgba(20,35,25,.04)] outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-muted/60 focus:border-forest focus:shadow-[0_0_0_4px_rgba(30,58,43,.12)] aria-[invalid=true]:border-stamp-ink";

function FieldShell({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-forest">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-stamp-ink">
          {error}
        </p>
      )}
    </div>
  );
}

export function ContactForm() {
  const { locale, m } = useI18n();
  const t = m.contact;
  const reduce = useReducedMotion();
  const turnstile = useRef<TurnstileInstance | undefined>(undefined);
  const [values, setValues] = useState({ name: "", email: "", topic: "booking", message: "", consent: false, website: "" });
  const [token, setToken] = useState("");
  const [errors, setErrors] = useState<Partial<Record<Field, ContactErrorKey>>>({});
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<Status>("idle");
  // The server had no email keys: the message was checked but not delivered, so the visitor must not expect a reply
  const [simulated, setSimulated] = useState(false);
  const [formError, setFormError] = useState<FormError>(null);

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (touched[key as Field]) setErrors(contactErrors({ ...next, turnstileToken: token }));
  };
  const blur = (key: Field) => {
    setTouched({ ...touched, [key]: true });
    setErrors(contactErrors({ ...values, turnstileToken: token }));
  };
  const errorFor = (key: Field) => (touched[key] && errors[key] ? t.errors[errors[key] as ContactErrorKey] : undefined);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found = contactErrors({ ...values, turnstileToken: token });
    setErrors(found);
    setTouched({ name: true, email: true, topic: true, message: true, consent: true });
    if (Object.keys(found).length > 0) {
      document.getElementById(`contact-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    if (!token) {
      setFormError(SITE_KEY ? "captcha" : "generic");
      return;
    }
    setStatus("sending");
    setFormError(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, turnstileToken: token, locale }),
      });
      if (response.ok) {
        const sent = (await response.json().catch(() => ({}))) as { simulated?: boolean };
        setSimulated(sent.simulated === true);
        setStatus("sent");
        return;
      }
      const body = (await response.json().catch(() => ({}))) as { errors?: Partial<Record<Field, ContactErrorKey>>; code?: string };
      if (response.status === 400 && body.errors && Object.keys(body.errors).length) {
        setErrors(body.errors);
      } else {
        setFormError(response.status === 429 ? "rateLimited" : body.code === "CAPTCHA_FAILED" ? "captcha" : "generic");
      }
    } catch {
      setFormError("generic");
    }
    setStatus("idle");
    turnstile.current?.reset();
    setToken("");
  }

  const consentText = t.consent.split("{privacy}");

  return (
    <div className="relative">
      <AnimatePresence mode="wait" initial={false}>
        {status === "sent" ? (
          <motion.div
            key="sent"
            initial={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
            animate={reduce ? { opacity: 1 } : { clipPath: "inset(0 0 0% 0)" }}
            transition={{ duration: reduce ? 0.15 : 0.9, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            className="rounded-[16px] border border-line bg-surface p-8 text-center"
          >
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-forest text-surface">
              <Check aria-hidden className="size-6" />
            </span>
            <h3 className="mt-5">{simulated ? t.simulatedTitle : t.successTitle}</h3>
            <p className="mt-2 text-muted">{simulated ? t.simulatedText : t.successText}</p>
            <div className="mt-6 flex justify-center">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setValues({ name: "", email: "", topic: "booking", message: "", consent: false, website: "" });
                  setTouched({});
                  setErrors({});
                  setStatus("idle");
                }}
              >
                {t.another}
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.form key="form" noValidate onSubmit={submit} exit={{ opacity: 0 }} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FieldShell id="contact-name" label={t.name} error={errorFor("name")}>
              <input
                id="contact-name"
                name="name"
                autoComplete="name"
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
                onBlur={() => blur("name")}
                aria-invalid={!!errorFor("name")}
                aria-describedby={errorFor("name") ? "contact-name-error" : undefined}
                className={inputClass}
              />
            </FieldShell>
            <FieldShell id="contact-email" label={t.email} error={errorFor("email")}>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={values.email}
                onChange={(e) => set("email", e.target.value)}
                onBlur={() => blur("email")}
                aria-invalid={!!errorFor("email")}
                aria-describedby={errorFor("email") ? "contact-email-error" : undefined}
                className={inputClass}
              />
            </FieldShell>
            <div className="sm:col-span-2">
              <FieldShell id="contact-topic" label={t.topic} error={errorFor("topic")}>
                <select
                  id="contact-topic"
                  name="topic"
                  value={values.topic}
                  onChange={(e) => set("topic", e.target.value)}
                  onBlur={() => blur("topic")}
                  className={`${inputClass} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%231E3A2B' stroke-width='2'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E")] bg-[position:right_0.9rem_center] bg-no-repeat pr-10`}
                >
                  {contactTopics.map((topic) => (
                    <option key={topic} value={topic}>
                      {t.topics[topic]}
                    </option>
                  ))}
                </select>
              </FieldShell>
            </div>
            <div className="sm:col-span-2">
              <FieldShell id="contact-message" label={t.message} error={errorFor("message")}>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  maxLength={2000}
                  value={values.message}
                  onChange={(e) => set("message", e.target.value)}
                  onBlur={() => blur("message")}
                  aria-invalid={!!errorFor("message")}
                  aria-describedby={errorFor("message") ? "contact-message-error" : undefined}
                  className={`${inputClass} resize-y`}
                />
              </FieldShell>
            </div>
            {/* Honeypot: hidden from people and screen readers; bots fill it in */}
            <div aria-hidden className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
              <label htmlFor="contact-website">Website</label>
              <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set("website", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-start gap-3 text-sm text-ink">
                <input
                  id="contact-consent"
                  type="checkbox"
                  checked={values.consent}
                  onChange={(e) => set("consent", e.target.checked)}
                  onBlur={() => blur("consent")}
                  aria-invalid={!!errorFor("consent")}
                  aria-describedby={errorFor("consent") ? "contact-consent-error" : undefined}
                  className="mt-0.5 size-5 shrink-0 accent-[var(--color-forest)]"
                />
                <span>
                  {consentText[0]}
                  <Link href={`/${locale}/privacy`} className="font-medium text-forest underline underline-offset-4">
                    {t.privacyLink}
                  </Link>
                  {consentText[1]}
                </span>
              </label>
              {errorFor("consent") && (
                <p id="contact-consent-error" className="mt-1.5 pl-8 text-sm text-stamp-ink">
                  {errorFor("consent")}
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              {SITE_KEY && (
                <Turnstile
                  ref={turnstile}
                  siteKey={SITE_KEY}
                  onSuccess={(value) => {
                    setToken(value);
                    setFormError((e) => (e === "captcha" ? null : e));
                  }}
                  onExpire={() => setToken("")}
                  onError={() => setToken("")}
                  options={{ language: locale, theme: "light", size: "flexible", appearance: "always" }}
                />
              )}
            </div>
            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
              <Button type="submit" arrow disabled={status === "sending"}>
                {status === "sending" ? (
                  <span className="inline-flex items-center gap-2">
                    <LoaderCircle aria-hidden className="size-4 animate-spin" />
                    {t.sending}
                  </span>
                ) : (
                  t.submit
                )}
              </Button>
              <p role="alert" className="text-sm text-stamp-ink">
                {formError ? t.errors[formError] : ""}
              </p>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
