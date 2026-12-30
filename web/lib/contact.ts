import { z } from "zod";
import { cleanLine, cleanText } from "./cleanText";

// The help-desk form, validated the same way in the browser and in /api/contact.
// Error messages are keys; the form shows them in the visitor's language.
export const contactTopics = ["booking", "accessibility", "account", "partnership", "other"] as const;
export type ContactTopic = (typeof contactTopics)[number];
export type ContactErrorKey = "required" | "name" | "email" | "topic" | "messageShort" | "messageLong" | "consent";

export const contactSchema = z.object({
  name: z.string().overwrite(cleanLine).trim().min(1, "required").min(2, "name").max(80, "name"),
  email: z.string().trim().min(1, "required").max(160, "email").pipe(z.email("email")),
  topic: z.enum(contactTopics, "topic"),
  message: z.string().overwrite(cleanText).trim().min(1, "required").min(10, "messageShort").max(2000, "messageLong"),
  consent: z.literal(true, "consent"),
  // Honeypot: hidden from people, bots fill it in. Must stay empty.
  website: z.string().max(0).optional().default(""),
  turnstileToken: z.string().max(2048).optional().default(""),
});

export type ContactInput = z.input<typeof contactSchema>;
export type ContactData = z.output<typeof contactSchema>;

// Field -> first error key, for showing next to each field
export function contactErrors(input: unknown): Partial<Record<keyof ContactData, ContactErrorKey>> {
  const result = contactSchema.safeParse(input);
  if (result.success) return {};
  const errors: Partial<Record<keyof ContactData, ContactErrorKey>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof ContactData;
    if (!errors[field]) errors[field] = issue.message as ContactErrorKey;
  }
  return errors;
}
