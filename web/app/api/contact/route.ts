import { createContactHandler, createRateLimiter } from "@/lib/contactHandler";
import { sendContact, verifyTurnstile } from "@/lib/contactServer";

// 5 messages per address per 15 minutes
const handle = createContactHandler({
  verifyCaptcha: verifyTurnstile,
  send: sendContact,
  limiter: createRateLimiter({ max: 5, windowMs: 15 * 60_000 }),
});

export async function POST(request: Request) {
  return handle(request);
}
