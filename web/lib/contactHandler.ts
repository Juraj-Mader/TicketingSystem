import { contactErrors, contactSchema, type ContactData } from "./contact";

const MAX_BODY_BYTES = 10_000;
const MAX_KEYS = 5_000;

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
        if (windows.size > MAX_KEYS) {
          for (const [k, w] of windows) if (t - w.start > windowMs) windows.delete(k);
          // Still too many: forget the oldest, so a flood of addresses can't fill the memory
          for (const k of windows.keys()) {
            if (windows.size <= MAX_KEYS) break;
            windows.delete(k);
          }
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
  // Attempts per visitor
  limiter: RateLimiter;
  // Messages sent by everyone together, so many addresses can't flood the mailbox
  quota: RateLimiter;
}

// The client's address as the hosting proxy reports it (Vercel sets x-forwarded-for)
function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

// One home or server gets a whole IPv6 /64, so its addresses count as one visitor
export function limitKey(ip: string): string {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - start.length - end.length);
  return [...start, ...Array<string>(zeros).fill("0"), ...end].slice(0, 4).map((part) => part.replace(/^0+(?=.)/, "")).join(":");
}

// Browsers say which site a request comes from; only our own form may post here
function fromAnotherSite(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== (request.headers.get("host") ?? new URL(request.url).host);
  } catch {
    return true;
  }
}

// The body as text, or null as soon as it is too large, without reading the rest
async function readBody(request: Request): Promise<string | null> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    bytes += value.byteLength;
    if (bytes > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

function json(body: unknown, status: number, headers?: Record<string, string>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export function createContactHandler(deps: ContactDeps) {
  return async function handle(request: Request): Promise<Response> {
    if (fromAnotherSite(request)) return json({ code: "FORBIDDEN" }, 403);
    const ip = clientIp(request);
    // Every attempt counts, valid or not
    const allowed = deps.limiter.take(limitKey(ip));
    if (!allowed.ok) {
      return json({ code: "RATE_LIMITED" }, 429, { "Retry-After": String(allowed.retryAfterSeconds) });
    }

    if (!/^application\/json\s*(;|$)/i.test(request.headers.get("content-type") ?? "")) return json({ code: "NOT_JSON" }, 415);
    const text = await readBody(request);
    if (text === null) return json({ code: "TOO_LARGE" }, 413);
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

    const room = deps.quota.take("everyone");
    if (!room.ok) return json({ code: "RATE_LIMITED" }, 429, { "Retry-After": String(room.retryAfterSeconds) });

    try {
      const result = await deps.send(data);
      return json({ ok: true, simulated: result.simulated }, 200);
    } catch {
      return json({ code: "SEND_FAILED" }, 502);
    }
  };
}
