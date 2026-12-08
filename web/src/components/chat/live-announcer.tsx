"use client";

import { useEffect, useState } from "react";
import { ENDED_COPY } from "@/components/chat/message-list";
import { useChatStore } from "@/stores/chat-store";

/**
 * Reads chat events out loud for screen readers: new messages, matches, the chat ending, nudges and
 * game invites. Visually hidden. (The message list itself isn't a live region: it's virtualized.)
 */
export function LiveAnnouncer() {
  const [text, setText] = useState("");

  useEffect(
    () =>
      useChatStore.subscribe((s, prev) => {
        const name = s.stranger?.nickname ?? "Stranger";
        const say = (line: string) => setText((old) => (old === line ? line + "\u00a0" : line));

        if (s.matchedAt !== prev.matchedAt && s.status === "chatting") {
          say(`Matched. You're chatting with ${name}.`);
          return;
        }
        if (s.status === "ended" && prev.status !== "ended" && s.endReason) {
          say(ENDED_COPY[s.endReason].title);
          return;
        }
        if (s.messages.length > prev.messages.length) {
          const last = s.messages.at(-1);
          if (last?.from === "stranger") say(`${name}: ${last.text}`);
        }
        if (s.nudgedAt && s.nudgedAt !== prev.nudgedAt) say(`${name} is checking if you're still there.`);
        if (s.game?.status === "invited" && !s.game.invitedByMe && s.game.id !== prev.game?.id) say(`${name} invited you to a game.`);
        if (s.game?.result && s.game.result !== prev.game?.result) {
          say(s.game.result === "won" ? "You won!" : s.game.result === "lost" ? `${name} won.` : "It's a draw.");
        }
      }),
    [],
  );

  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {text}
    </div>
  );
}
