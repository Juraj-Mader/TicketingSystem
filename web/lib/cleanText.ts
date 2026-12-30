// Removes characters nobody can see from text a visitor wrote. They can hide instructions meant for an AI assistant
// that reads the message later (Unicode "tag" letters, zero-width spaces), or show text in a different order than it is
// written. Kept: the joiners that emoji and some languages need, and the selector that makes emoji colourful.
const INVISIBLE = /(?![\u200c\u200d])\p{Cf}|[\u{e0000}-\u{e0fff}\ufe00-\ufe0d]|[\u200c\u200d]{2,}/gu;
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g;

export const cleanText = (text: string) => text.replace(/\r\n?/g, "\n").replace(INVISIBLE, "").replace(CONTROL, "");

// Also without line breaks, for text that ends up in an email's subject
export const cleanLine = (text: string) => cleanText(text).replace(/[\n\t\u2028\u2029]+/g, " ");
