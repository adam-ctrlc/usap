import { chatConfig } from "../config.js";
import type { User } from "./state.js";

/** Sliding-window limit: at most `messageBurst` messages per `messageWindowMs`. Returns false if over. */
export function takeMessageSlot(user: User, now = Date.now()): boolean {
  const recent = user.recentMessages;
  while (recent.length && now - recent[0]! >= chatConfig.messageWindowMs) recent.shift();
  if (recent.length >= chatConfig.messageBurst) return false;
  recent.push(now);
  return true;
}
