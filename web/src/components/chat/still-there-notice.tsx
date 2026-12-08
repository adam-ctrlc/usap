"use client";

import { BellRingIcon, EyeOffIcon, HandIcon, XIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Hint } from "@/components/kit";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/stores/chat-store";

/** How long your message can sit unseen before we suggest a nudge. */
const UNSEEN_MS = 30_000;

const card = "flex items-center gap-3 rounded-2xl border border-border/60 bg-card/80 py-2 pr-2 pl-3.5";
const action =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

/** Renders a translated sentence, swapping {placeholders} for styled nodes. */
function rich(text: string, parts: Record<string, ReactNode>) {
  return text.split(/(\{\w+\})/).map((s, i) => {
    const k = /^\{(\w+)\}$/.exec(s)?.[1];
    return k && k in parts ? <Fragment key={i}>{parts[k]}</Fragment> : s;
  });
}

/** Your latest message, if they haven't replied since. */
function useWaitingOn() {
  return useChatStore((s) => {
    for (let i = s.messages.length - 1; i >= 0; i--) {
      const m = s.messages[i]!;
      if (m.from === "stranger") return null;
      if (m.status === "sent" && !m.unsent) return m.id === s.seenId ? null : m;
    }
    return null;
  });
}

/**
 * Pops up above the message box when the other person seems gone:
 * - they nudged you: "X is checking if you're still there"  [I'm here]
 * - your message is unseen and they switched tabs (right away) or 30s passed: [Nudge]
 */
export function StillThereNotice() {
  const t = useT();
  const name = useChatStore((s) => s.stranger?.nickname) ?? t("Stranger");
  const away = useChatStore((s) => s.strangerAway);
  const typing = useChatStore((s) => s.strangerTyping);
  const nudgedAt = useChatStore((s) => s.nudgedAt);
  const { nudge, dismissNudge, sendMessage } = useChatStore.getState();
  const waitingOn = useWaitingOn();

  const [staleId, setStaleId] = useState<string | null>(null);
  const [nudgedFor, setNudgedFor] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const waitingId = waitingOn?.id ?? null;
  const waitingSince = waitingOn?.receivedAt ?? 0;
  useEffect(() => {
    if (!waitingId) return;
    const t = setTimeout(() => setStaleId(waitingId), Math.max(0, waitingSince + UNSEEN_MS - Date.now()));
    return () => clearTimeout(t);
  }, [waitingId, waitingSince]);

  const unseen = waitingId !== null && !typing && (away || staleId === waitingId);
  const view = nudgedAt ? "nudged" : unseen ? "unseen" : null;
  const alreadyNudged = nudgedFor !== null && nudgedFor === waitingId;

  const sendNudge = async () => {
    if (!waitingId) return;
    setSending(true);
    if (await nudge()) setNudgedFor(waitingId);
    setSending(false);
  };

  return (
    <AnimatePresence initial={false}>
      {view && (
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 8, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: 8, height: 0 }}
          transition={{ duration: 0.2 }}
          role="status"
          className="overflow-hidden"
        >
          {view === "nudged" ? (
            <div className={cn(card, "border-primary/30")}>
              <BellRingIcon className="size-4 shrink-0 text-primary" />
              <p className="min-w-0 flex-1 text-xs">
                {rich(t("{name} is checking if you're still there."), { name: <span className="font-medium">{name}</span> })}
              </p>
              <button type="button" onClick={() => sendMessage(t("I'm here!"))} className={cn(action, "bg-primary text-primary-foreground hover:bg-primary/90")}>
                <HandIcon className="size-3.5" /> {t("I'm here")}
              </button>
              <Hint label={t("Dismiss")} side="top">
                <button
                  type="button"
                  aria-label={t("Dismiss")}
                  onClick={dismissNudge}
                  className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <XIcon className="size-4" />
                </button>
              </Hint>
            </div>
          ) : (
            <div className={card}>
              <EyeOffIcon className="size-4 shrink-0 text-muted-foreground" />
              <p className="min-w-0 flex-1 text-xs text-muted-foreground">
                {alreadyNudged ? (
                  <>{t("Nudged. {name} will get a ping.", { name })}</>
                ) : away ? (
                  rich(t("{name} is on another tab right now."), { name: <span className="font-medium text-foreground">{name}</span> })
                ) : (
                  rich(t("{name} hasn't seen your message yet."), { name: <span className="font-medium text-foreground">{name}</span> })
                )}
              </p>
              {!alreadyNudged && (
                <button type="button" onClick={sendNudge} disabled={sending} className={cn(action, "bg-muted hover:bg-muted/70")}>
                  <BellRingIcon className="size-3.5" /> {t("Nudge")}
                </button>
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
