"use client";

import { RefreshCwIcon, SkipForwardIcon, XIcon, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useChatStore } from "@/stores/chat-store";

const CONFIRM_MS = 3000;

export interface SkipAction {
  label: string;
  icon: LucideIcon;
  tone: "neutral" | "danger" | "brand";
  run: () => void;
}

/**
 * The one "next" action of the chat (cancel / skip / new), Omegle-style:
 * skipping a live chat needs a second press to confirm. Also bound to Esc.
 */
export function useSkip(): SkipAction {
  const router = useRouter();
  const status = useChatStore((s) => s.status);
  const leaveChat = useChatStore((s) => s.leaveChat);
  const startSearch = useChatStore((s) => s.startSearch);
  const cancelSearch = useChatStore((s) => s.cancelSearch);
  const [confirming, setConfirming] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [prevStatus, setPrevStatus] = useState(status);
  if (status !== prevStatus) {
    setPrevStatus(status);
    setConfirming(false);
  }

  const run = useCallback(() => {
    if (status === "ended") return startSearch();
    if (status !== "chatting") {
      cancelSearch();
      router.push("/");
      return;
    }
    if (!confirming) {
      setConfirming(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setConfirming(false), CONFIRM_MS);
      return;
    }
    leaveChat();
  }, [status, confirming, startSearch, cancelSearch, router, leaveChat]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Let open popovers/dialogs (emoji picker, reactions, report) handle Esc themselves.
      if (document.querySelector("[data-slot=popover-content], [data-slot=dialog-content], [data-slot=dropdown-menu-content]")) return;
      if (useChatStore.getState().replyingTo) return useChatStore.getState().setReplyingTo(null);
      e.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [run]);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  if (status === "ended") return { label: "New chat", icon: RefreshCwIcon, tone: "brand", run };
  if (status !== "chatting") return { label: "Cancel", icon: XIcon, tone: "neutral", run };
  if (confirming) return { label: "Sure?", icon: SkipForwardIcon, tone: "danger", run };
  return { label: "Skip", icon: SkipForwardIcon, tone: "neutral", run };
}
