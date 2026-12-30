import { describe, expect, it, vi } from "vitest";
import { createContactHandler, createRateLimiter, limitKey } from "./contactHandler";

const valid = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  topic: "booking",
  message: "Hello, I have a question about my booking.",
  consent: true,
  website: "",
  turnstileToken: "XXXX.DUMMY.TOKEN.XXXX",
};

function request(body: unknown, ip = "203.0.113.5", headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `${ip}, 10.0.0.1`, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function setup(captchaOk = true) {
  let now = 1_000_000;
  const send = vi.fn(async () => ({ simulated: false }));
  const verifyCaptcha = vi.fn(async () => captchaOk);
  const handle = createContactHandler({
    send,
    verifyCaptcha,
    limiter: createRateLimiter({ max: 3, windowMs: 10 * 60_000, now: () => now }),
    quota: createRateLimiter({ max: 6, windowMs: 60 * 60_000, now: () => now }),
  });
  return { handle, send, verifyCaptcha, advance: (ms: number) => (now += ms) };
}

describe("POST /api/contact", () => {
  it("contact_validPayload_ok", async () => {
    const { handle, send, verifyCaptcha } = setup();
    const response = await handle(request(valid));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true });
    expect(verifyCaptcha).toHaveBeenCalledWith("XXXX.DUMMY.TOKEN.XXXX", "203.0.113.5");
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ name: "Ada Lovelace", email: "ada@example.com", topic: "booking" }));
  });

  it("contact_honeypotFilled_rejected", async () => {
    const { handle, send } = setup();
    const response = await handle(request({ ...valid, website: "http://spam.example" }));
    expect(response.status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it("contact_invalidEmail_400", async () => {
    const { handle, send } = setup();
    const response = await handle(request({ ...valid, email: "not-an-email" }));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ errors: { email: "email" } });
    expect(send).not.toHaveBeenCalled();
  });

  it("contact_rateLimitedPerIp", async () => {
    const { handle, send, advance } = setup();
    for (let i = 0; i < 3; i++) expect((await handle(request(valid))).status).toBe(200);
    const limited = await handle(request(valid));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await handle(request(valid, "198.51.100.7"))).status).toBe(200);
    expect(send).toHaveBeenCalledTimes(4);
    advance(10 * 60_000 + 1);
    expect((await handle(request(valid))).status).toBe(200);
  });

  it("refuses a failed captcha", async () => {
    const { handle, send } = setup(false);
    const response = await handle(request(valid));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "CAPTCHA_FAILED" });
    expect(send).not.toHaveBeenCalled();
  });

  // Nobody could check the visitor, so nothing is sent; 503 because trying the check again wouldn't help
  it("refuses with 503 when the captcha can't be checked", async () => {
    const { handle, send, verifyCaptcha } = setup();
    verifyCaptcha.mockRejectedValueOnce(new Error("secret is missing"));
    const response = await handle(request(valid));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ code: "CAPTCHA_UNAVAILABLE" });
    expect(send).not.toHaveBeenCalled();
  });

  it("refuses a body that isn't JSON or is too large", async () => {
    const { handle } = setup();
    expect((await handle(request("{oops"))).status).toBe(400);
    expect((await handle(request({ ...valid, message: "x".repeat(20_000) }))).status).toBe(413);
  });

  it("answers 502 when sending fails, without leaking why", async () => {
    const { handle, send } = setup();
    send.mockRejectedValueOnce(new Error("smtp password wrong"));
    const response = await handle(request(valid));
    expect(response.status).toBe(502);
    expect(JSON.stringify(await response.json())).not.toContain("smtp");
  });

  it("refuses other websites' pages, but not our own form", async () => {
    const { handle, send } = setup();
    expect((await handle(request(valid, "1.1.1.1", { origin: "https://evil.example" }))).status).toBe(403);
    expect((await handle(request(valid, "1.1.1.1", { origin: "null" }))).status).toBe(403);
    expect((await handle(request(valid, "1.1.1.1", { "sec-fetch-site": "cross-site" }))).status).toBe(403);
    expect(send).not.toHaveBeenCalled();
    expect((await handle(request(valid, "1.1.1.1", { origin: "http://localhost", "sec-fetch-site": "same-origin" }))).status).toBe(200);
  });

  // A plain HTML form on another site can't send JSON's content type
  it("refuses a body that isn't sent as JSON", async () => {
    const { handle } = setup();
    expect((await handle(request(valid, "1.1.1.1", { "content-type": "text/plain" }))).status).toBe(415);
  });

  it("stops reading a large body instead of loading all of it", async () => {
    const { handle } = setup();
    let sent = 0;
    const endless = new ReadableStream<Uint8Array>({ pull: (c) => (sent++, c.enqueue(new Uint8Array(4_000))) });
    const init = { method: "POST", headers: { "content-type": "application/json" }, body: endless, duplex: "half" };
    expect((await handle(new Request("http://localhost/api/contact", init))).status).toBe(413);
    expect(sent).toBeLessThan(10);
  });

  it("limits everyone together, so many addresses can't flood the mailbox", async () => {
    const { handle, send } = setup();
    for (let i = 0; i < 6; i++) expect((await handle(request(valid, `198.51.100.${i}`))).status).toBe(200);
    expect((await handle(request(valid, "198.51.100.99"))).status).toBe(429);
    expect(send).toHaveBeenCalledTimes(6);
  });

  it("counts all addresses of one IPv6 network as one visitor", () => {
    expect(limitKey("2001:db8:1:2:aaaa::1")).toBe(limitKey("2001:0DB8:1:2:bbbb:cccc:dddd:eeee"));
    expect(limitKey("2001:db8:1:2::1")).not.toBe(limitKey("2001:db8:1:3::1"));
    expect(limitKey("2001:db8::1")).toBe("2001:db8:0:0");
    expect(limitKey("203.0.113.5")).toBe("203.0.113.5");
  });

  it("remembers a limited number of addresses", () => {
    const limiter = createRateLimiter({ max: 1, windowMs: 60_000, now: () => 0 });
    for (let i = 0; i < 5_001; i++) limiter.take(`visitor ${i}`);
    expect(limiter.take("visitor 5000").ok).toBe(false);
    expect(limiter.take("visitor 0").ok).toBe(true);
  });
});
