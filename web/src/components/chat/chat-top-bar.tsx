"use client";

import { AnimatePresence, motion } from "motion/react";
import { ReportDialog } from "@/components/chat/report-dialog";
import { SaveChatButton } from "@/components/chat/save-chat-button";
import { StrangerAvatar } from "@/components/chat/stranger-avatar";
import { Hint, StatusDot } from "@/components/kit";
import type { SkipAction } from "@/hooks/use-skip";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/stores/chat-store";

/** Floating pill header: who you're talking to + the skip action. */
export function ChatTopBar({ skip }: { skip: SkipAction }) {
  const t = useT();
  const status = useChatStore((s) => s.status);
  const stranger = useChatStore((s) => s.stranger);
  const typing = useChatStore((s) => s.strangerTyping);
  const away = useChatStore((s) => s.strangerAway);

  const ended = status === "ended";
  const subtitle = t(ended ? "Left the chat" : typing ? "Typing..." : away ? "Away" : "Online");

  return (
    <div className="glass flex items-center gap-3 rounded-full py-1.5 pr-1.5 pl-1.5 shadow-lg shadow-black/5">
      <StrangerAvatar animal={stranger?.animal} className="size-9" />
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-medium">{stranger?.nickname ?? t("Stranger")}</p>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <StatusDot tone={ended || (away && !typing) ? "offline" : "online"} className="size-1.5" />
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={subtitle}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className={cn(typing && !ended && "text-primary")}
            >
              {subtitle}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      <SaveChatButton />
      {!ended && <ReportDialog />}

      <Hint label={skip.label === "Sure?" ? t("Click again to leave this chat") : t("Shortcut: Esc")}>
      <motion.button
        type="button"
        layout
        onClick={skip.run}
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className={cn(
          "flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors",
          skip.tone === "neutral" && "bg-muted hover:bg-muted/70",
          skip.tone === "danger" && "bg-destructive/15 text-destructive",
          skip.tone === "brand" && "bg-primary text-primary-foreground",
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={skip.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="flex items-center gap-1.5"
          >
            <skip.icon className="size-4" />
            {t(skip.label)}
          </motion.span>
        </AnimatePresence>
      </motion.button>
      </Hint>
    </div>
  );
}
