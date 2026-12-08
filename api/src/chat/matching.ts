import { env } from "../config.js";
import { pairLonelyUsersWithBots } from "./bots.js";
import type { ChatContext } from "./context.js";
import { findMatches } from "./matchmaker.js";
import { startChat } from "./session.js";

/** Pair whoever can be paired right now. Runs on every join and on a timer (for interest timeouts). */
export function runMatchmaker(ctx: ChatContext) {
  for (const { a, b, commonInterests, sharedTopic } of findMatches()) startChat(ctx, a, b, commonInterests, sharedTopic);
  if (env.mockStranger) pairLonelyUsersWithBots(ctx);
}
