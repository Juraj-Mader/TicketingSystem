import { describe, expect, it } from "vitest";
import { CONSENT_COOKIE, CONSENT_VERSION, consentCookie, readConsent } from "./consent";

const NOW = new Date("2026-12-29T10:00:00Z");

function cookieHeader(setCookie: string) {
  // "name=value; Max-Age=...; Path=/" -> "name=value", as the browser sends it back
  return setCookie.split(";")[0];
}

describe("consent", () => {
  it("consent_defaultsToNecessaryOnly", () => {
    const state = readConsent("");
    expect(state.answered).toBe(false);
    expect(state.consent.analytics).toBe(false);
    expect(state.consent.media).toBe(false);
  });

  it("consent_rejectPersists", () => {
    const written = consentCookie({ analytics: false, media: false }, NOW);
    expect(written).toContain(`${CONSENT_COOKIE}=`);
    expect(written).toContain(`Max-Age=${180 * 24 * 60 * 60}`);
    const state = readConsent(`NEXT_LOCALE=sk; ${cookieHeader(written)}`);
    expect(state.answered).toBe(true);
    expect(state.consent).toMatchObject({ analytics: false, media: false });
  });

  it("keeps an accepted choice", () => {
    const state = readConsent(cookieHeader(consentCookie({ analytics: true, media: true }, NOW)));
    expect(state).toMatchObject({ answered: true, consent: { analytics: true, media: true } });
  });

  it("consent_versionBumpAsksAgain", () => {
    const old = encodeURIComponent(JSON.stringify({ v: CONSENT_VERSION - 1, analytics: true, media: true, at: NOW.toISOString() }));
    const state = readConsent(`${CONSENT_COOKIE}=${old}`);
    expect(state.answered).toBe(false);
    expect(state.consent.analytics).toBe(false);
  });

  it("treats a damaged cookie as no answer", () => {
    expect(readConsent(`${CONSENT_COOKIE}=%7Bnot-json`).answered).toBe(false);
  });
});
