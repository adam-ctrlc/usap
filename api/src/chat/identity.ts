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

export function randomIdentity(): { nickname: string; animal: Animal } {
  const animal = pick(ANIMALS);
  return { nickname: `${pick(ADJECTIVES)} ${title(animal)}`, animal };
}
