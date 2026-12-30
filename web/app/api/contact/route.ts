import { createContactHandler, createRateLimiter } from "@/lib/contactHandler";
import { sendContact, verifyTurnstile } from "@/lib/contactServer";

// Seconds; the captcha check and sending are given up after this
export const maxDuration = 20;

// 5 messages per visitor per 15 minutes, 30 from everyone per hour
const handle = createContactHandler({
  verifyCaptcha: verifyTurnstile,
  send: sendContact,
  limiter: createRateLimiter({ max: 5, windowMs: 15 * 60_000 }),
  quota: createRateLimiter({ max: 30, windowMs: 60 * 60_000 }),
});

export async function POST(request: Request) {
  return handle(request);
}
