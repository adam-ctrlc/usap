import { chatConfig } from "../config.js";
import type { User } from "./state.js";

const LINK = /https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|xyz|ru|io|co|ly|me|gg|app|link|click|top)\b/i;
const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();

/** Copy-paste spam and link floods. Returns a friendly reason to refuse, or null if the message is fine. */
export function spamCheck(user: User, text: string, now = Date.now()): string | null {
  const recent = user.recentTexts.filter((m) => now - m.at < 60_000);
  const norm = normalize(text);
  const link = LINK.test(text);

  const lastSame = recent.slice(-(chatConfig.maxRepeats - 1));
  if (
    lastSame.length === chatConfig.maxRepeats - 1 &&
    lastSame.every((m) => m.text === norm && now - m.at < chatConfig.repeatWindowMs)
  ) {
    return "You already sent that a few times.";
  }
  if (link && recent.filter((m) => m.link).length >= chatConfig.maxLinksPerMinute) {
    return "Too many links. Try again in a minute.";
  }

  recent.push({ text: norm, at: now, link });
  user.recentTexts = recent.slice(-10);
  return null;
}
