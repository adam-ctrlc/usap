"use client";

import { useEffect, useRef } from "react";
import { translate } from "@/lib/i18n";
import { useChatStore } from "@/stores/chat-store";

/** Prefixes the tab title with an unread count while the tab is hidden. */
export function useUnreadTitle() {
  const messages = useChatStore((s) => s.messages);
  const unread = useRef(0);
  const baseTitle = useRef<string | null>(null);

  useEffect(() => {
    baseTitle.current ??= document.title;
    const reset = () => {
      if (!document.hidden) {
        unread.current = 0;
        document.title = baseTitle.current ?? document.title;
      }
    };
    document.addEventListener("visibilitychange", reset);
    return () => {
      document.removeEventListener("visibilitychange", reset);
      if (baseTitle.current) document.title = baseTitle.current;
    };
  }, []);

  useEffect(() => {
    const last = messages.at(-1);
    if (!last || last.from !== "stranger" || !document.hidden) return;
    unread.current += 1;
    document.title = `(${unread.current}) ${translate("New message")} | ${baseTitle.current ?? "usap"}`;
  }, [messages]);
}
