"use client";

import { useEffect } from "react";
import { useChatStore } from "@/stores/chat-store";

/** Tells the stranger when this tab goes to the background ("Away") and comes back. */
export function usePresence() {
  const chatting = useChatStore((s) => s.status === "chatting");
  const matchedAt = useChatStore((s) => s.matchedAt);

  useEffect(() => {
    if (!chatting) return;
    const send = () => useChatStore.getState().reportPresence(document.hidden);
    // Matched while this tab was already hidden: say so right away.
    if (document.hidden) send();
    document.addEventListener("visibilitychange", send);
    return () => document.removeEventListener("visibilitychange", send);
  }, [chatting, matchedAt]);
}
