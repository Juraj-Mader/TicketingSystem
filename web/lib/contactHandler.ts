import { contactErrors, contactSchema, type ContactData } from "./contact";

const MAX_BODY_BYTES = 10_000;

export interface RateLimiter {
  // true if this key may go ahead (and counts it); otherwise how long to wait
  take(key: string): { ok: true } | { ok: false; retryAfterSeconds: number };
}

// Fixed window per key, in memory. Best effort: each server instance counts on its own and a
// restart forgets, which is fine for a contact form (documented in web/README.md).
export function createRateLimiter({ max, windowMs, now = Date.now }: { max: number; windowMs: number; now?: () => number }): RateLimiter {
  const windows = new Map<string, { start: number; count: number }>();
  return {
    take(key) {
      const t = now();
      const current = windows.get(key);
      if (!current || t - current.start > windowMs) {
        windows.set(key, { start: t, count: 1 });
        if (windows.size > 5_000) {
          for (const [k, w] of windows) if (t - w.start > windowMs) windows.delete(k);
        }
        return { ok: true };
      }
      if (current.count >= max) {
        return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((current.start + windowMs - t) / 1000)) };
      }
      current.count += 1;
      return { ok: true };
    },
  };
}

export interface ContactDeps {
  // Throws when the visitor can't be checked at all
  verifyCaptcha(token: string, ip: string): Promise<boolean>;
  send(message: ContactData): Promise<{ simulated: boolean }>;
  limiter: RateLimiter;
}

// The client's address as the hosting proxy reports it (Vercel sets x-forwarded-for)
function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

function json(body: unknown, status: number, headers?: Record<string, string>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export function createContactHandler(deps: ContactDeps) {
  return async function handle(request: Request): Promise<Response> {
    const ip = clientIp(request);
    // Every attempt counts, valid or not
    const allowed = deps.limiter.take(ip);
    if (!allowed.ok) {
      return json({ code: "RATE_LIMITED" }, 429, { "Retry-After": String(allowed.retryAfterSeconds) });
    }

    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return json({ code: "TOO_LARGE" }, 413);
    let input: unknown;
    try {
      input = JSON.parse(text);
    } catch {
      return json({ code: "INVALID_JSON" }, 400);
    }

    const parsed = contactSchema.safeParse(input);
    if (!parsed.success) {
      const errors = contactErrors(input);
      // The honeypot is not a field people see: answer without field errors
      if (errors.website) return json({ code: "REJECTED" }, 400);
      return json({ code: "VALIDATION_FAILED", errors }, 400);
    }

    const data = parsed.data;
    if (!data.turnstileToken) return json({ code: "CAPTCHA_FAILED" }, 400);
    let human: boolean;
    try {
      human = await deps.verifyCaptcha(data.turnstileToken, ip);
    } catch (error) {
      // Not checked means not sent
      console.error("[contact] message refused, captcha unavailable:", error instanceof Error ? error.message : "unknown error");
      return json({ code: "CAPTCHA_UNAVAILABLE" }, 503);
    }
    if (!human) return json({ code: "CAPTCHA_FAILED" }, 400);

    try {
      const result = await deps.send(data);
      return json({ ok: true, simulated: result.simulated }, 200);
    } catch {
      return json({ code: "SEND_FAILED" }, 502);
    }
  };
}
