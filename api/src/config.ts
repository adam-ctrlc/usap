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
  /** After this long in the queue, a user may be matched with someone who shares no interests. */
  interestTimeoutMs: 7_000,
  /** Avoid re-matching the same two people unless they've waited this long. */
  rematchCooldownMs: 15_000,
  /** How often the matchmaker re-scans the queue. */
  matchTickMs: 1_000,
  maxMessageLength: 1_000,
  maxInterests: 8,
  maxInterestLength: 24,
  /** Rate limit: at most N messages per window. */
  messageBurst: 6,
  messageWindowMs: 3_000,
};
