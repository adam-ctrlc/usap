"use client";

import { CheckIcon, HomeIcon, PencilIcon, RefreshCwIcon, ReplyIcon, SendHorizontalIcon, ShieldAlertIcon, XIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EmojiPickerButton } from "@/components/chat/emoji-picker-button";
import { GameCard } from "@/components/chat/game-card";
import { GamesButton } from "@/components/chat/games-button";
import { StillThereNotice } from "@/components/chat/still-there-notice";
import { StrangerAvatar } from "@/components/chat/stranger-avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { GradientButton, Hint } from "@/components/kit";
import { buttonVariants } from "@/components/ui/button";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { hasLink } from "@/lib/links";
import { useT } from "@/lib/i18n";
import { PERSONAL_INFO_LABEL, personalInfoIn } from "@/lib/personal-info";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/stores/chat-store";

const TYPING_IDLE_MS = 1500;

/** Floating pill input with a round send button inside. Turns into "find someone new" once the chat ends. */
export function Composer() {
  const t = useT();
  const status = useChatStore((s) => s.status);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const setTyping = useChatStore((s) => s.setTyping);
  const startSearch = useChatStore((s) => s.startSearch);
  const me = useChatStore((s) => s.me);
  const strangerName = useChatStore((s) => s.stranger?.nickname) ?? t("Stranger");
  const replyingTo = useChatStore((s) => (s.replyingTo ? s.messages.find((m) => m.id === s.replyingTo) : undefined));
  const setReplyingTo = useChatStore((s) => s.setReplyingTo);
  const editingId = useChatStore((s) => s.editingId);
  const setEditingId = useChatStore((s) => s.setEditingId);
  const editMessage = useChatStore((s) => s.editMessage);

  const [text, setText] = useState("");
  const typingRef = useRef(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);

  const chatting = status === "chatting";
  const canSend = chatting && text.trim().length > 0;
  const draftPersonal = chatting ? personalInfoIn(text) : null;
  const draftWarning = draftPersonal
    ? t("Heads up: that looks like {thing}. Strangers can save it and share it. Only send it if you're sure.", {
        thing: t(PERSONAL_INFO_LABEL[draftPersonal]),
      })
    : chatting && hasLink(text)
      ? t("Heads up: links aren't clickable here, and the stranger will see a safety warning. Never share personal info or your socials with someone you just met.")
      : null;

  const [prevStatus, setPrevStatus] = useState(status);
  if (status !== prevStatus) {
    setPrevStatus(status);
    if (status !== "chatting") setText("");
  }

  const { contextSafe } = useGSAP({ scope: sendRef });
  const flySendIcon = contextSafe(() => {
    if (prefersReducedMotion()) return;
    gsap
      .timeline()
      .to("[data-send-icon]", { x: 22, y: -16, rotate: -25, opacity: 0, duration: 0.22, ease: "power2.in" })
      .set("[data-send-icon]", { x: -18, y: 14, rotate: 0 })
      .to("[data-send-icon]", { x: 0, y: 0, opacity: 1, duration: 0.35, ease: "back.out(2)" });
  });

  const stopTyping = useCallback(() => {
    if (typingTimer.current) clearTimeout(typingTimer.current);
    if (typingRef.current) {
      typingRef.current = false;
      setTyping(false);
    }
  }, [setTyping]);

  useEffect(() => {
    typingRef.current = false;
    if (status === "chatting") inputRef.current?.focus();
  }, [status]);

  useEffect(() => () => void (typingTimer.current && clearTimeout(typingTimer.current)), []);

  // Start editing: load the message into the box. Stop editing: clear it again.
  const [prevEditing, setPrevEditing] = useState(editingId);
  if (editingId !== prevEditing) {
    setPrevEditing(editingId);
    const editing = editingId ? useChatStore.getState().messages.find((m) => m.id === editingId) : undefined;
    setText(editing?.text ?? "");
  }
  useEffect(() => {
    if (!editingId) return;
    const el = inputRef.current;
    el?.focus();
    requestAnimationFrame(() => el?.setSelectionRange(el.value.length, el.value.length));
  }, [editingId]);

  const replyId = replyingTo?.id;
  useEffect(() => {
    if (replyId) inputRef.current?.focus();
  }, [replyId]);

  /** Every change to the draft goes through here so the typing indicator stays in sync. */
  const updateDraft = (next: string) => {
    setText(next);
    if (!chatting) return;
    if (!typingRef.current) {
      typingRef.current = true;
      setTyping(true);
    }
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, TYPING_IDLE_MS);
  };

  // Suggested text (icebreakers) replaces the draft. A ref keeps the subscription on the latest updateDraft.
  const updateDraftRef = useRef(updateDraft);
  useLayoutEffect(() => {
    updateDraftRef.current = updateDraft;
  });
  useEffect(
    () =>
      useChatStore.subscribe((s) => {
        if (!s.pendingDraft) return;
        updateDraftRef.current(s.pendingDraft);
        useChatStore.setState({ pendingDraft: null });
        requestAnimationFrame(() => {
          const el = inputRef.current;
          el?.focus();
          el?.setSelectionRange(el.value.length, el.value.length);
        });
      }),
    [],
  );

  const insertEmoji = (emoji: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    updateDraft(text.slice(0, start) + emoji + text.slice(end));
    const caret = start + emoji.length;
    requestAnimationFrame(() => el?.setSelectionRange(caret, caret));
  };

  const submit = () => {
    if (!canSend) return;
    if (editingId) {
      editMessage(editingId, text);
      stopTyping();
      inputRef.current?.focus();
      return;
    }
    sendMessage(text);
    setText("");
    stopTyping();
    flySendIcon();
    inputRef.current?.focus();
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status === "ended" ? (
        <motion.div
          key="ended"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={spring.soft}
          className="flex items-center justify-center gap-2"
        >
          <GradientButton size="lg" onClick={startSearch} className="h-12 rounded-full px-6">
            <RefreshCwIcon /> {t("Find someone new")}
          </GradientButton>
          <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-full px-5")}>
            <HomeIcon /> {t("Home")}
          </Link>
        </motion.div>
      ) : (
        <motion.div
          key="input"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={spring.soft}
          className="flex flex-col gap-2"
        >
          {chatting && <GameCard />}
          {chatting && <StillThereNotice />}
          <AnimatePresence initial={false}>
            {editingId && (
              <motion.div
                key="edit"
                initial={{ opacity: 0, y: 8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: 8, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card/80 py-2 pr-2 pl-3.5">
                  <PencilIcon className="size-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium">{t("Editing message")}</p>
                    <p className="truncate text-xs text-muted-foreground">{t("Press Enter to save, Esc to cancel")}</p>
                  </div>
                  <Hint label={t("Cancel edit")} side="top">
                    <button
                      type="button"
                      aria-label={t("Cancel edit")}
                      onClick={() => setEditingId(null)}
                      className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <XIcon className="size-4" />
                    </button>
                  </Hint>
                </div>
              </motion.div>
            )}
            {replyingTo && (
              <motion.div
                key="reply"
                initial={{ opacity: 0, y: 8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: 8, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card/80 py-2 pr-2 pl-3.5">
                  <ReplyIcon className="size-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium">
                      {replyingTo.from === "me" ? t("Replying to yourself") : t("Replying to {name}", { name: strangerName })}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{replyingTo.text}</p>
                  </div>
                  <Hint label={t("Cancel reply")} side="top">
                  <button
                    type="button"
                    aria-label={t("Cancel reply")}
                    onClick={() => setReplyingTo(null)}
                    className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <XIcon className="size-4" />
                  </button>
                  </Hint>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence initial={false}>
            {draftWarning && (
              <motion.div
                initial={{ opacity: 0, y: 8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: 8, height: 0 }}
                transition={{ duration: 0.2 }}
                role="note"
                className="overflow-hidden"
              >
                <div className="flex items-start gap-2 rounded-2xl bg-amber-500/10 px-3.5 py-2 text-xs text-amber-700 dark:text-amber-300">
                  <ShieldAlertIcon className="mt-px size-3.5 shrink-0" />
                  <span>{draftWarning}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="relative">
          <Tooltip>
            <TooltipTrigger
              render={<div className="absolute bottom-2 left-2 z-10" />}
              aria-label={me ? t("You appear as {name}", { name: me.nickname }) : t("Your anonymous identity")}
            >
              <StrangerAvatar animal={me?.animal} tone="me" className="size-9" />
            </TooltipTrigger>
            <TooltipContent side="top">{me ? t("You appear as {name}", { name: me.nickname }) : t("You're anonymous")}</TooltipContent>
          </Tooltip>
          <textarea
            ref={inputRef}
            value={text}
            disabled={!chatting}
            rows={1}
            maxLength={1000}
            onChange={(e) => updateDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && (replyingTo || editingId)) {
                e.stopPropagation();
                if (editingId) setEditingId(null);
                else setReplyingTo(null);
                return;
              }
              // Up arrow in an empty box: edit your last message.
              if (e.key === "ArrowUp" && !text && !editingId) {
                const last = useChatStore.getState().messages.findLast((m) => m.from === "me" && m.status === "sent" && !m.unsent);
                if (last) {
                  e.preventDefault();
                  setEditingId(last.id);
                }
                return;
              }
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={t("Type a message...")}
            aria-label={editingId ? t("Edit your message") : t("Message {name}", { name: strangerName })}
            className="glass field-sizing-content block max-h-40 min-h-13 w-full resize-none rounded-[1.625rem] py-3.5 pr-32 pl-14 text-[0.95rem] shadow-lg shadow-black/5 transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-60"
          />
          <GamesButton disabled={!chatting} className="absolute right-[5.5rem] bottom-2" />
          <EmojiPickerButton onPick={insertEmoji} disabled={!chatting} className="absolute right-12 bottom-2" />
          <Hint label={editingId ? t("Save edit") : t("Send")} side="top">
          <motion.button
            ref={sendRef}
            type="button"
            onClick={submit}
            disabled={!canSend}
            aria-label={editingId ? t("Save edit") : t("Send message")}
            whileTap={{ scale: 0.88 }}
            animate={{ scale: canSend ? 1 : 0.85, opacity: canSend ? 1 : 0.45 }}
            transition={spring.snappy}
            className="absolute right-2 bottom-2 grid size-9 place-items-center overflow-hidden rounded-full bg-primary text-primary-foreground shadow-md shadow-brand/30 outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:pointer-events-none disabled:shadow-none"
          >
            {editingId ? <CheckIcon className="size-4" /> : <SendHorizontalIcon data-send-icon className="size-4" />}
          </motion.button>
          </Hint>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
