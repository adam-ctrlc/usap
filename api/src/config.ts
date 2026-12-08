import { z } from "zod";

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  /** Dev helper: pair lonely users with a fake stranger (bot). Never enabled in production. */
  MOCK_STRANGER: z.enum(["true", "false"]).default("false"),
  MOCK_STRANGER_DELAY_MS: z.coerce.number().int().nonnegative().default(2500),
  /** Extra words to mask in chat, comma-separated. */
  EXTRA_BLOCKED_WORDS: z.string().default(""),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment:", z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGIN.split(",").map((o) => o.trim()).filter(Boolean),
  mockStranger: parsed.data.MOCK_STRANGER === "true" && parsed.data.NODE_ENV !== "production",
};

/** Tunables for matchmaking and chat. */
export const chatConfig = {
  /**
   * Matching relaxes the longer you wait: at first only someone who shares an interest,
   * then someone into a related topic, then anyone.
   */
  topicAfterMs: 2_000,
  anyoneAfterMs: 5_000,
  /** If nobody waiting shares even a related topic with you, stop waiting for one after this long. */
  aloneGraceMs: 1_500,
  /** People you talked to this recently are tried last (not blocked). */
  recentPartnerWindowMs: 10 * 60_000,
  /** Avoid re-matching the same two people unless they've waited this long. */
  rematchCooldownMs: 15_000,
  /** How often the matchmaker re-scans the queue. */
  matchTickMs: 500,
  /** At most one nudge ("still there?") per this long. */
  nudgeCooldownMs: 20_000,
  maxMessageLength: 1_000,
  /** The same message this many times in a row (within repeatWindowMs) is refused: copy-paste spam. */
  maxRepeats: 3,
  repeatWindowMs: 30_000,
  /** At most this many messages containing links per minute. */
  maxLinksPerMinute: 3,
  /** Reported by this many different people, or rated badly often: matched with others like them first. */
  lowTrustReporters: 2,
  lowTrustDownvotes: 3,
  /** A trusted person waits this long before being matched with a low-trust one. */
  lowTrustAfterMs: 5_000,
  maxInterests: 8,
  maxInterestLength: 24,
  /** Rate limit: at most N messages per window. */
  messageBurst: 6,
  messageWindowMs: 3_000,
};
