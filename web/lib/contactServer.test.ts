import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { verifyTurnstile } from "./contactServer";

const PASS_ALL_SECRET = "1x0000000000000000000000000000000AA";
const cloudflare = vi.fn<typeof fetch>();
const answer = (body: unknown, status = 200) => cloudflare.mockResolvedValueOnce(Response.json(body, { status }));
const sentSecret = () => (cloudflare.mock.calls[0][1]?.body as URLSearchParams).get("secret");

beforeEach(() => {
  vi.stubGlobal("fetch", cloudflare);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "real-secret");
});

afterEach(() => {
  cloudflare.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("verifyTurnstile", () => {
  it("passes or refuses as Cloudflare says", async () => {
    answer({ success: true });
    expect(await verifyTurnstile("token", "203.0.113.5")).toBe(true);
    expect(sentSecret()).toBe("real-secret");
    answer({ success: false, "error-codes": ["invalid-input-response"] });
    expect(await verifyTurnstile("token", "203.0.113.5")).toBe(false);
  });

  it.each([
    ["missing", ""],
    ["blank", "  "],
    ["Cloudflare's always-pass test key", PASS_ALL_SECRET],
  ])("in production, throws without asking Cloudflare when the secret is %s", async (_, secret) => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", secret);
    answer({ success: true });
    await expect(verifyTurnstile("token", "203.0.113.5")).rejects.toThrow("TURNSTILE_SECRET_KEY");
    expect(cloudflare).not.toHaveBeenCalled();
  });

  it("uses the test key only outside production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    answer({ success: true });
    expect(await verifyTurnstile("token", "unknown")).toBe(true);
    expect(sentSecret()).toBe(PASS_ALL_SECRET);
  });

  it("throws when Cloudflare can't be reached, breaks or refuses our secret", async () => {
    cloudflare.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(verifyTurnstile("token", "unknown")).rejects.toThrow();
    cloudflare.mockResolvedValueOnce(new Response("<html>", { status: 502 }));
    await expect(verifyTurnstile("token", "unknown")).rejects.toThrow();
    answer({ success: false, "error-codes": ["invalid-input-secret"] });
    await expect(verifyTurnstile("token", "unknown")).rejects.toThrow("invalid-input-secret");
  });
});
