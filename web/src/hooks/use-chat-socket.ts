"use client";

import { useEffect } from "react";
import { getSocket } from "@/lib/socket";
import { useChatStore } from "@/stores/chat-store";

/** Wires socket events into the chat store for as long as the component is mounted. */
export function useChatSocket({ autoStart = true }: { autoStart?: boolean } = {}) {
  useEffect(() => {
    const socket = getSocket();
    const s = useChatStore.getState();

    socket.on("connect", s._onConnect);
    socket.on("disconnect", s._onDisconnect);
    socket.on("queue:searching", s._onSearching);
    socket.on("chat:matched", s._onMatched);
    socket.on("chat:message", s._onMessage);
    socket.on("chat:typing", s._onTyping);
    socket.on("chat:reaction", s._onReaction);
    socket.on("chat:unsent", s._onUnsent);
    socket.on("chat:seen", s._onSeen);
    socket.on("chat:edited", s._onEdited);
    socket.on("game:state", s._onGame);
    socket.on("chat:presence", s._onPresence);
    socket.on("chat:nudge", s._onNudge);
    socket.on("chat:ended", ({ reason }) => s._onEnded(reason));
    socket.on("connect_error", () => useChatStore.setState({ connectError: true }));

    // Make sure persisted prefs are loaded before joining the queue.
    // startSearch() does nothing until the community rules are accepted (the rules screen shows instead).
    let cancelled = false;
    void Promise.resolve(useChatStore.persist.rehydrate()).then(() => {
      if (cancelled) return;
      useChatStore.setState({ hydrated: true });
      if (autoStart) useChatStore.getState().startSearch();
    });

    return () => {
      cancelled = true;
      socket.removeAllListeners();
      socket.disconnect();
      useChatStore.setState({ status: "idle", connected: false, strangerTyping: false });
    };
  }, [autoStart]);
}
