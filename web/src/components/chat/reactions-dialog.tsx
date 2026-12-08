"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { StrangerAvatar } from "@/components/chat/stranger-avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n";
import { REACTION_META, ReactionIcon } from "@/lib/reactions";
import type { Reaction } from "@/lib/socket-events";
import { cn } from "@/lib/utils";
import { useChatStore, type UiMessage } from "@/stores/chat-store";

/** The reaction badge under a bubble. Clicking it opens "Message reactions" (who reacted with what), like Messenger. */
export function ReactionsDialog({
  message,
  live,
  onRemoveMine,
  className,
}: {
  message: UiMessage;
  live: boolean;
  onRemoveMine: () => void;
  className?: string;
}) {
  const t = useT();
  const me = useChatStore((s) => s.me);
  const stranger = useChatStore((s) => s.stranger);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Reaction | "all">("all");

  const people = [
    message.reactions.me && {
      key: "me" as const,
      name: me?.nickname ?? t("You"),
      animal: me?.animal,
      reaction: message.reactions.me,
    },
    message.reactions.stranger && {
      key: "stranger" as const,
      name: stranger?.nickname ?? t("Stranger"),
      animal: stranger?.animal,
      reaction: message.reactions.stranger,
    },
  ].filter(Boolean) as { key: "me" | "stranger"; name: string; animal?: string; reaction: Reaction }[];

  const kinds = [...new Set(people.map((p) => p.reaction))];
  const shown = tab === "all" ? people : people.filter((p) => p.reaction === tab);
  if (people.length === 0) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setTab("all");
      }}
    >
      <DialogTrigger
        aria-label={t("See who reacted")}
        className={cn(
          "flex items-center gap-0.5 rounded-full border border-border bg-card px-1.5 py-0.5 shadow-sm transition-transform outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
      >
        {kinds.map((r) => (
          <ReactionIcon key={r} reaction={r} className="text-sm" />
        ))}
        {people.length > 1 && <span className="ml-0.5 text-[10px] font-medium text-muted-foreground">{people.length}</span>}
      </DialogTrigger>

      <DialogContent className="gap-3 rounded-2xl p-0 pb-2 sm:max-w-sm">
        <DialogHeader className="px-5 pt-5">
          <DialogTitle className="text-center text-base">{t("Message reactions")}</DialogTitle>
        </DialogHeader>

        {/* tabs: All + one per emoji */}
        <div className="flex gap-1 border-b border-border px-3">
          {(["all", ...kinds] as const).map((k) => {
            const count = k === "all" ? people.length : people.filter((p) => p.reaction === k).length;
            const active = tab === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={cn(
                  "relative flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {k === "all" ? t("All") : <ReactionIcon reaction={k} className="text-base" />}
                <span>{count}</span>
                {active && (
                  <motion.span
                    layoutId={`reaction-tab-${message.id}`}
                    className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-primary"
                  />
                )}
              </button>
            );
          })}
        </div>

        <ul className="flex flex-col px-2">
          {shown.map((p, i) => {
            const removable = p.key === "me" && live;
            return (
              <motion.li
                key={p.key}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <button
                  type="button"
                  disabled={!removable}
                  onClick={() => {
                    onRemoveMine();
                    if (people.length === 1) setOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors enabled:hover:bg-muted disabled:cursor-default"
                >
                  <StrangerAvatar animal={p.animal} tone={p.key === "me" ? "me" : "stranger"} className="size-9" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {p.name}
                      {p.key === "me" && <span className="font-normal text-muted-foreground"> {t("(you)")}</span>}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {removable ? t("Click to remove") : t(REACTION_META[p.reaction].label)}
                    </span>
                  </span>
                  <ReactionIcon reaction={p.reaction} className="text-2xl" />
                </button>
              </motion.li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
