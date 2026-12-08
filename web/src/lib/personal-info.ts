/** Spots personal info people shouldn't share with strangers. Shown as a gentle warning, never blocked. */

export type PersonalInfoKind = "phone" | "email" | "social" | "address";

const APPS = "ig|insta|instagram|snap|snapchat|sc|discord|telegram|tg|whatsapp|wa|fb|facebook|messenger|tiktok|twitter|kik|viber|line|wechat";

const PATTERNS: [PersonalInfoKind, RegExp][] = [
  ["email", /[\w.+-]+@[\w-]+\.[a-z]{2,}/i],
  // 7+ digits, allowing spaces, dashes, dots and brackets between them: 0917 123 4567, +63 (2) 8123-4567
  ["phone", /(?:\+?\d[\s\-.()]*){7,}/],
  ["social", new RegExp(`\\b(?:${APPS})\\b\\s*(?:[:=-]|is|id|me|@)\\s*@?[\\w.]{3,}|\\badd me (?:on|sa) (?:${APPS})\\b|(?:^|\\s)@[a-z0-9_.]{3,}\\b`, "i")],
  ["address", /\b\d{1,5}\s+[a-z]+(?:\s[a-z]+)?\s+(?:street|st|avenue|ave|road|rd|blvd|boulevard|lane|ln|drive|dr)\b|\b(?:barangay|brgy|purok|zip code|postal code)\b|\bi live (?:at|on|in) \d/i],
];

export function personalInfoIn(text: string): PersonalInfoKind | null {
  for (const [kind, pattern] of PATTERNS) if (pattern.test(text)) return kind;
  return null;
}

export const PERSONAL_INFO_LABEL: Record<PersonalInfoKind, string> = {
  phone: "a phone number",
  email: "an email address",
  social: "a social media account",
  address: "an address",
};
