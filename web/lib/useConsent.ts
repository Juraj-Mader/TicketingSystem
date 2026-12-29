"use client";

import { useMemo, useSyncExternalStore } from "react";
import { CONSENT_CHANGED, CONSENT_COOKIE, consentCookie, readConsent, type ConsentChoices, type ConsentState } from "./consent";

function subscribe(onChange: () => void) {
  window.addEventListener(CONSENT_CHANGED, onChange);
  return () => window.removeEventListener(CONSENT_CHANGED, onChange);
}

// The raw cookie value is a stable string, so it can be a store snapshot
function snapshot(): string {
  return document.cookie.split("; ").find((part) => part.startsWith(`${CONSENT_COOKIE}=`)) ?? "";
}

export function saveConsent(choices: ConsentChoices) {
  document.cookie = consentCookie(choices, new Date(), location.protocol === "https:");
  window.dispatchEvent(new Event(CONSENT_CHANGED));
}

// ready is false on the server and during hydration: nothing optional loads, no banner flashes
export function useConsent(): ConsentState & { ready: boolean } {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  return useMemo(() => (raw === null ? { ready: false, ...readConsent("") } : { ready: true, ...readConsent(raw) }), [raw]);
}
