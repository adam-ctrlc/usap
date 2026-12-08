import { randomUUID } from "node:crypto";
import { randomIdentity } from "./identity.js";

/**
 * A fake stranger for local development, so you can test the chat UI alone.
 * Enable with MOCK_STRANGER=true in api/.env. Say "bye" to make it leave, or ask for a "link"
 * to see the link-safety warning.
 */

export interface MockStrangerHooks {
  typing: (on: boolean) => void;
  message: (text: string) => void;
  react: (messageId: string, reaction: "love" | "haha" | "like") => void;
  seen: (messageId: string) => void;
  leave: () => void;
}

const GREETINGS = ["hey!", "hii", "hello stranger", "yo, what's up?", "hey there, how's it going?"];
const GREETING_REPLIES = [
  "hey hey! how's your day going?",
  "hi! where are you chatting from?",
  "hello! what brings you here today?",
  "heyy, nice to meet you",
];
const ANSWERS = [
  "hmm good question, honestly not sure",
  "yeah I think so",
  "haha no way",
  "a little bit of everything to be honest",
  "depends on the day lol",
  "I'd say yes",
  "I've been asking myself the same thing",
];
const REACTIONS = ["haha nice", "oh that's cool", "wait really?", "same tbh", "interesting", "lol fair", "I like that"];
const FOLLOW_UPS = [
  "what do you do for fun?",
  "watched anything good lately?",
  "what kind of music are you into?",
  "are you a morning or night person?",
  "what's the best thing that happened to you this week?",
  "any plans for the weekend?",
];
const FAREWELLS = ["aw ok, bye! nice talking to you", "bye bye, take care", "cya! this was fun"];

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
const between = (min: number, max: number) => min + Math.random() * (max - min);

const SKETCHY_LINKS = [
  "omg check this out www.free-gift-cards.xyz/claim",
  "you should see this bit.ly/3xYz9Qp",
  "here https://totally-legit-prizes.ru/win",
];

/** Lets you test translation locally: say "hola", "bonjour" or "konnichiwa" (or name the language). */
const FOREIGN: [RegExp, string[]][] = [
  [/\b(hola|spanish|espa[nñ]ol)\b/, ["¡Hola! ¿Cómo estás? Yo estoy aprendiendo a cocinar esta semana.", "Me encanta la música, sobre todo cuando viajo en tren."]],
  [/\b(bonjour|french|fran[cç]ais)\b/, ["Bonjour ! Je viens de rentrer d'une longue promenade au parc.", "J'adore les films anciens, surtout le dimanche soir."]],
  [/\b(konnichiwa|japanese)\b/, ["こんにちは！今日はとても良い天気ですね。", "最近、新しいアニメを見始めました。"]],
];

function replyTo(text: string): string {
  const t = text.toLowerCase();
  for (const [pattern, lines] of FOREIGN) if (pattern.test(t)) return pick(lines);
  // Lets you test the link warning locally: ask the mock stranger for a "link".
  if (/\b(link|url|website|site)\b/.test(t)) return pick(SKETCHY_LINKS);
  if (/^(hi+|hello|hey+|yo|sup|hola)\b/.test(t)) return pick(GREETING_REPLIES);
  if (t.includes("?")) return pick(ANSWERS);
  return Math.random() < 0.5 ? pick(REACTIONS) : `${pick(REACTIONS)}. ${pick(FOLLOW_UPS)}`;
}

export class MockStranger {
  readonly id = `bot:${randomUUID()}`;
  readonly nickname: string;
  readonly animal: string;
  private timers = new Set<NodeJS.Timeout>();
  private pendingReply: NodeJS.Timeout | null = null;
  private stopped = false;

  /** `avoid` = the person it's chatting with, so the two never look the same. */
  constructor(
    private readonly hooks: MockStrangerHooks,
    avoid?: { nickname: string; animal: string },
  ) {
    const identity = randomIdentity(avoid);
    this.nickname = identity.nickname;
    this.animal = identity.animal;
  }

  start() {
    this.later(between(700, 1500), () => this.say(pick(GREETINGS)));
  }

  /** Called whenever the human sends a message. Replies once to a burst of messages. */
  onMessage(text: string, messageId: string) {
    if (this.pendingReply) clearTimeout(this.pendingReply);
    this.later(between(250, 600), () => this.hooks.seen(messageId));
    // Sometimes react to what you said, so reactions can be tested locally.
    if (Math.random() < 0.4) this.later(between(400, 900), () => this.hooks.react(messageId, pick(["love", "haha", "like"] as const)));
    if (/\b(bye|goodbye|cya|see ya)\b/i.test(text)) {
      this.say(pick(FAREWELLS), () => this.later(900, () => this.hooks.leave()));
      return;
    }
    this.pendingReply = this.later(between(600, 1400), () => this.say(replyTo(text)));
  }

  /** Someone asked "still there?". */
  onNudge() {
    if (this.pendingReply) clearTimeout(this.pendingReply);
    this.pendingReply = this.later(between(700, 1400), () => this.say(pick(["sorry, I'm here!", "haha yes still here", "oops, was making a snack. I'm back"])));
  }

  stop() {
    this.stopped = true;
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
  }

  /** Show the typing indicator for a believable amount of time, then send. */
  private say(text: string, after?: () => void) {
    this.hooks.typing(true);
    const typingMs = Math.min(3000, 500 + text.length * 45);
    this.later(typingMs, () => {
      this.hooks.typing(false);
      this.hooks.message(text);
      after?.();
    });
  }

  private later(ms: number, fn: () => void) {
    const t = setTimeout(() => {
      this.timers.delete(t);
      if (!this.stopped) fn();
    }, ms);
    this.timers.add(t);
    return t;
  }
}
