import "server-only";
import { Resend } from "resend";
import type { ContactData } from "./contact";

// Cloudflare's official always-pass test secret, used when no real key is configured
const TEST_SECRET = "1x0000000000000000000000000000000AA";

export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY || TEST_SECRET, response: token });
  if (ip !== "unknown") body.set("remoteip", ip);
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8_000),
    });
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}

// Sends through Resend when RESEND_API_KEY and CONTACT_TO are set; otherwise only logs that a
// message arrived (topic and length, never the visitor's details)
export async function sendContact(message: ContactData): Promise<{ simulated: boolean }> {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO;
  if (!key || !to) {
    console.info(`[contact] simulated send: topic=${message.topic}, ${message.message.length} characters`);
    return { simulated: true };
  }
  const { error } = await new Resend(key).emails.send({
    from: process.env.CONTACT_FROM || "Perfora <onboarding@resend.dev>",
    to,
    replyTo: message.email,
    subject: `[Perfora] ${message.topic}: ${message.name}`,
    text: `${message.message}\n\n— ${message.name} <${message.email}>`,
  });
  if (error) throw new Error(`Resend refused the message: ${error.name}`);
  return { simulated: false };
}
