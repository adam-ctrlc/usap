import type { Reaction } from "./socket-events";
import { cn } from "./utils";

/** Reaction key -> emoji (Facebook-style set). Keys are validated on the server (REACTIONS in api/src/types.ts). */
export const REACTION_META: Record<Reaction, { emoji: string; label: string }> = {
  like: { emoji: "\u{1F44D}", label: "Like" },
  love: { emoji: "\u{2764}\u{FE0F}", label: "Love" },
  haha: { emoji: "\u{1F606}", label: "Haha" },
  wow: { emoji: "\u{1F62E}", label: "Wow" },
  sad: { emoji: "\u{1F622}", label: "Sad" },
  angry: { emoji: "\u{1F621}", label: "Angry" },
};

export const REACTION_KEYS = Object.keys(REACTION_META) as Reaction[];

/** Renders a reaction emoji. Size it with text-* classes. */
export function ReactionIcon({ reaction, className }: { reaction: Reaction; className?: string }) {
  const meta = REACTION_META[reaction];
  return (
    <span role="img" aria-label={meta.label} className={cn("inline-block leading-none select-none", className)}>
      {meta.emoji}
    </span>
  );
}
