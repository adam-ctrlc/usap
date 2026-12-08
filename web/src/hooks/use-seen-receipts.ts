"use client";

import { useEffect } from "react";
import { useChatStore } from "@/stores/chat-store";

const lastStrangerMessageId = (s: ReturnType<typeof useChatStore.getState>) => {
  for (let i = s.messages.length - 1; i >= 0; i--) if (s.messages[i]!.from === "stranger") return s.messages[i]!.id;
  return null;
};

/** Sends a "seen" receipt for the stranger's latest message, but only while you can actually see the tab. */
export function useSeenReceipts() {
  const messageId = useChatStore(lastStrangerMessageId);
  const chatting = useChatStore((s) => s.status === "chatting");

  useEffect(() => {
    if (!messageId || !chatting) return;
    const send = () => {
      if (!document.hidden) useChatStore.getState().markSeen(messageId);
    };
    send();
    document.addEventListener("visibilitychange", send);
    return () => document.removeEventListener("visibilitychange", send);
  }, [messageId, chatting]);
}
