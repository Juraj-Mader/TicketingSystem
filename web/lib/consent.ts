// Cookie consent: which optional storage the visitor allows. Kept in the strictly necessary
// `perfora_consent` cookie for 180 days. Bumping CONSENT_VERSION asks everyone again.
export const CONSENT_COOKIE = "perfora_consent";
export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE = 180 * 24 * 60 * 60; // seconds
export const OPEN_CONSENT = "perfora:open-consent";
export const CONSENT_CHANGED = "perfora:consent-changed";

export interface ConsentChoices {
  analytics: boolean; // Vercel Web Analytics
  media: boolean; // OpenStreetMap embeds
}

export interface ConsentState {
  answered: boolean;
  consent: ConsentChoices;
}

const necessaryOnly: ConsentChoices = { analytics: false, media: false };

// Reads the choice from a Cookie header / document.cookie; no valid, current answer = necessary only
export function readConsent(cookieHeader: string): ConsentState {
  const raw = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${CONSENT_COOKIE}=`))
    ?.slice(CONSENT_COOKIE.length + 1);
  if (!raw) return { answered: false, consent: necessaryOnly };
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<{ v: number; analytics: unknown; media: unknown }>;
    if (parsed.v !== CONSENT_VERSION) return { answered: false, consent: necessaryOnly };
    return { answered: true, consent: { analytics: parsed.analytics === true, media: parsed.media === true } };
  } catch {
    return { answered: false, consent: necessaryOnly };
  }
}

// The Set-Cookie / document.cookie string that stores a choice
export function consentCookie(choices: ConsentChoices, now: Date, secure = false): string {
  const value = encodeURIComponent(
    JSON.stringify({ v: CONSENT_VERSION, analytics: choices.analytics, media: choices.media, at: now.toISOString() }),
  );
  return `${CONSENT_COOKIE}=${value}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure ? "; Secure" : ""}`;
}
