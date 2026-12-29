"use client";

export const OPEN_CONSENT = "perfora:open-consent";

// Reopens the cookie preferences (the consent manager listens for this event)
export function CookieSettingsButton({ label, className = "" }: { label: string; className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT))} className={className}>
      {label}
    </button>
  );
}
