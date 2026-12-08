/**
 * Anonymous "{Adjective} {Animal}" identities, like Google Docs' anonymous viewers.
 * Animal keys must match the icons in web/src/lib/animals.ts.
 */
export const ANIMALS = ["cat", "dog", "bird", "fish", "rabbit", "snail", "squirrel", "turtle", "panda", "shrimp", "beetle"] as const;
export type Animal = (typeof ANIMALS)[number];

const ADJECTIVES = [
  "Curious", "Sleepy", "Brave", "Cheerful", "Gentle", "Witty", "Sunny", "Chill", "Clever", "Cozy",
  "Bouncy", "Mellow", "Swift", "Quiet", "Lucky", "Fuzzy", "Jolly", "Dreamy", "Nimble", "Plucky",
];

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
const title = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** A random identity; pass the other person's to make sure the two of you look different. */
export function randomIdentity(avoid?: { nickname: string; animal: string }): { nickname: string; animal: Animal } {
  const animal = pick(ANIMALS.filter((a) => a !== avoid?.animal));
  const adjective = pick(ADJECTIVES.filter((adj) => !avoid?.nickname.startsWith(adj + " ")));
  return { nickname: `${adjective} ${title(animal)}`, animal };
}

/** Give `b` a new identity if it looks like `a`'s (same animal or same name), so a chat never shows "X chatting with X". */
export function makeDistinct(a: { nickname: string; animal: string }, b: { nickname: string; animal: string }) {
  if (a.animal !== b.animal && a.nickname !== b.nickname) return;
  const next = randomIdentity(a);
  b.animal = next.animal;
  b.nickname = next.nickname;
}
