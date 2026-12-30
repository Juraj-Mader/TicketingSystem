"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { UserRound, X } from "lucide-react";
import { hover } from "@/components/ui/hover";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/components/providers/I18nProvider";
import { setDemoSession } from "@/lib/demoSession";

// "Continue as demo customer": a single button. There is deliberately no username or password field.
// The native <dialog> gives the focus trap, Escape and the inert page behind it.
export function SignInModal({ open, onClose, onSignedIn }: { open: boolean; onClose: () => void; onSignedIn: () => void }) {
  const { m } = useI18n();
  const t = m.booking.signIn;
  const dialog = useRef<HTMLDialogElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      aria-labelledby="signin-title"
      className="m-auto w-[min(28rem,calc(100vw-2rem))] overflow-visible bg-transparent p-0 backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      {open && (
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 380, damping: 30 }}
          className="relative rounded-[20px] border border-line bg-surface p-6 shadow-[0_40px_80px_-30px_rgba(20,35,25,.5)] sm:p-8"
        >
          <button type="button" onClick={onClose} aria-label={t.cancel} className={`absolute right-3 top-3 grid size-9 place-items-center rounded-[10px] text-muted ${hover.quiet}`}>
            <X aria-hidden className="size-5" />
          </button>
          <span className="grid size-12 place-items-center rounded-[14px] bg-sage text-forest">
            <UserRound aria-hidden className="size-6" />
          </span>
          <h2 id="signin-title" className="mt-5 !text-[1.4rem]">
            {t.title}
          </h2>
          <p className="mt-3 text-muted">{t.text}</p>
          <div className="mt-6 flex flex-col gap-3">
            <Button
              autoFocus
              arrow
              onClick={() => {
                setDemoSession(true);
                onSignedIn();
              }}
              className="w-full"
            >
              {t.button}
            </Button>
            <Button variant="secondary" onClick={onClose} className="w-full">
              {t.cancel}
            </Button>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-muted">{t.note}</p>
        </motion.div>
      )}
    </dialog>
  );
}
