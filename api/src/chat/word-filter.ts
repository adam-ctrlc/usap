import { env } from "../config.js";

/**
 * Masks offensive words in chat messages with asterisks ("f***" style is too easy to read, so the whole
 * word is masked). Catches common disguises: CAPS, repeated letters ("fuuuck") and look-alike
 * characters ("sh1t", "@ss"). Words are matched whole, so "class" or "Scunthorpe" are left alone.
 *
 * Entries ending in "*" also match longer forms ("fuck*" catches "fucking", "fucker").
 */
const WORDS = [
  // English profanity and sexual terms
  "fuck*", "motherfuck*", "shit", "shits", "shitty", "bullshit", "bitch*", "cunt*", "dick", "dicks", "dickhead*",
  "cock", "cocks", "pussy", "pussies", "asshole*", "bastard*", "slut*", "whore*", "twat*", "wank*", "jizz",
  "cum", "cumming", "dildo*", "porn*", "nudes",
  // slurs
  "nigger*", "nigga*", "faggot*", "fag", "fags", "retard*", "tranny", "trannies", "chink*", "spic", "spics",
  "kike*", "dyke*",
  // self-harm bait
  "kys",
  // Filipino
  "putangina*", "tangina*", "puta", "gago", "gaga", "tarantado", "pakyu", "kantot*", "puke", "titi", "bayag",
  ...env.EXTRA_BLOCKED_WORDS.split(",").map((w) => w.trim().toLowerCase()).filter(Boolean),
];

/** Characters people swap in to dodge filters. */
const LOOKALIKES: Record<string, string> = {
  a: "a@4",
  e: "e3",
  i: "i1!|",
  o: "o0",
  s: "s$5",
  t: "t7",
  g: "g9",
  u: "uv",
};

const escape = (c: string) => c.replace(/[\\^$.*+?()[\]{}|/-]/g, "\\$&");

function wordPattern(word: string) {
  const open = word.endsWith("*");
  const letters = [...(open ? word.slice(0, -1) : word)]
    .map((c) => `[${[...(LOOKALIKES[c] ?? c)].map(escape).join("")}]+`)
    .join("");
  return open ? `${letters}[\\p{L}\\p{N}]*` : letters;
}

const PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${WORDS.map(wordPattern).join("|")})(?![\\p{L}\\p{N}])`,
  "giu",
);

/** True if the text contains a blocked word. */
export const hasBlockedWord = (text: string) => {
  PATTERN.lastIndex = 0;
  return PATTERN.test(text);
};

/** Replaces every blocked word with asterisks of the same length. */
export const maskBlockedWords = (text: string) => text.replace(PATTERN, (m) => "*".repeat([...m].length));
