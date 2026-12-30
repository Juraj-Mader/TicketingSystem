import { describe, expect, it, vi } from "vitest";
import { createContactHandler, createRateLimiter } from "./contactHandler";

const valid = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  topic: "booking",
  message: "Hello, I have a question about my booking.",
  consent: true,
  website: "",
  turnstileToken: "XXXX.DUMMY.TOKEN.XXXX",
};

function request(body: unknown, ip = "203.0.113.5") {
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `${ip}, 10.0.0.1` },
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
});
