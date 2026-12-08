"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDownIcon, GlobeIcon, LightbulbIcon, ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { EndedIllustration } from "@/components/chat/ended-illustration";
import { JumpToMessageContext } from "@/components/chat/jump-context";
import { MessageBubble } from "@/components/chat/message-bubble";
import { StrangerAvatar } from "@/components/chat/stranger-avatar";
import { TypingIndicator } from "@/components/chat/typing-indicator";
import { Chip, Hint } from "@/components/kit";
import { useT } from "@/lib/i18n";
import { randomIcebreaker } from "@/lib/icebreakers";
import { languageLabel } from "@/lib/locale";
import { spring } from "@/lib/motion";
import { useChatStore, type LocalEndReason } from "@/stores/chat-store";

export const ENDED_COPY: Record<LocalEndReason, { title: string; text: string }> = {
  "you-left": { title: "You left the chat", text: "Ready for another conversation?" },
  "stranger-left": { title: "Stranger left the chat", text: "No worries, there are plenty more people to meet." },
  "stranger-disconnected": { title: "Stranger disconnected", text: "Looks like they lost connection. Find someone new below." },
  "connection-lost": { title: "Connection lost", text: "Check your internet, then find someone new." },
  reported: { title: "You reported this stranger", text: "Thanks for keeping usap safe. You won't be matched with them again." },
};

/** Renders a translated sentence, swapping {placeholders} for styled nodes. */
function rich(text: string, parts: Record<string, ReactNode>) {
  return text.split(/(\{\w+\})/).map((s, i) => {
    const k = /^\{(\w+)\}$/.exec(s)?.[1];
    return k && k in parts ? <Fragment key={i}>{parts[k]}</Fragment> : s;
  });
}

/** How close to the bottom (px) still counts as "at the bottom" for auto-scrolling. */
const STICK_THRESHOLD = 120;

/** "You're X, chatting with Y" header with both animal avatars. */
function ChatIntro() {
  const t = useT();
  const stranger = useChatStore((s) => s.stranger);
  const me = useChatStore((s) => s.me);
  const common = useChatStore((s) => s.commonInterests);
  const sharedLanguage = useChatStore((s) => s.sharedLanguage);
  const sharedTopic = useChatStore((s) => s.sharedTopic);
  const chatting = useChatStore((s) => s.status === "chatting");
  const saidSomething = useChatStore((s) => s.messages.some((m) => m.from === "me"));
  const suggestDraft = useChatStore((s) => s.suggestDraft);
  const lastIcebreaker = useRef<string | undefined>(undefined);
  const icebreaker = () => {
    const q = randomIcebreaker(lastIcebreaker.current);
    lastIcebreaker.current = q;
    suggestDraft(q);
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.4 }}
      className="flex flex-col items-center pb-2 text-center"
    >
      <div className="flex items-center">
        <motion.div initial={{ x: 14, scale: 0.6 }} animate={{ x: 0, scale: 1 }} transition={{ ...spring.bouncy, delay: 0.2 }}>
          <StrangerAvatar animal={me?.animal} tone="me" className="size-12 ring-4 ring-background" />
        </motion.div>
        <motion.div
          initial={{ x: -14, scale: 0.6 }}
          animate={{ x: 0, scale: 1 }}
          transition={{ ...spring.bouncy, delay: 0.28 }}
          className="-ml-3"
        >
          <StrangerAvatar animal={stranger?.animal} className="size-12 ring-4 ring-background" />
        </motion.div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {rich(t("You're {me}, chatting with {stranger}. Say hi!"), {
          me: <span className="font-medium text-primary">{me?.nickname ?? t("anonymous")}</span>,
          stranger: <span className="font-medium text-foreground">{stranger?.nickname ?? t("Stranger")}</span>,
        })}
      </p>
      {common.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1 text-xs text-muted-foreground">
          {t("You both like")}
          {common.map((c, i) => (
            <Chip key={c} size="sm" animated delay={0.2 + i * 0.06}>
              #{c}
            </Chip>
          ))}
        </div>
      )}
      {common.length === 0 && sharedTopic && (
        <div className="mt-2 flex items-center justify-center gap-1 text-xs text-muted-foreground">
          {t("You're both into")}
          <Chip size="sm" animated delay={0.2}>
            {sharedTopic}
          </Chip>
        </div>
      )}
      {sharedLanguage && (
        <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
          <GlobeIcon className="size-3" /> {t("You both speak {language}", { language: languageLabel(sharedLanguage) })}
        </p>
      )}
      <AnimatePresence>
        {chatting && !saidSomething && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ delay: 0.4 }}
            className="mt-3"
          >
            <Chip variant="outline" onClick={icebreaker} className="px-3 py-1">
              <LightbulbIcon className="size-3.5" /> {t("Need an icebreaker?")}
            </Chip>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** "How was this chat?" thumbs up/down. Thumbs down a lot = matched with others like you first. */
function RateChat() {
  const t = useT();
  const rated = useChatStore((s) => s.rated);
  const rateChat = useChatStore((s) => s.rateChat);
  const thumb =
    "grid size-10 place-items-center rounded-full border border-border text-muted-foreground transition-colors outline-none hover:border-primary/50 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring";
  return (
    <div className="mt-4 flex h-10 items-center gap-3 text-sm text-muted-foreground">
      {rated ? (
        <motion.span initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
          {t("Thanks, that helps us match people better.")}
        </motion.span>
      ) : (
        <>
          <span>{t("How was this chat?")}</span>
          <Hint label={t("Good chat")} side="top">
            <button type="button" aria-label={t("Good chat")} onClick={() => rateChat(true)} className={thumb}>
              <ThumbsUpIcon className="size-4" />
            </button>
          </Hint>
          <Hint label={t("Not great")} side="top">
            <button type="button" aria-label={t("Not great")} onClick={() => rateChat(false)} className={thumb}>
              <ThumbsDownIcon className="size-4" />
            </button>
          </Hint>
        </>
      )}
    </div>
  );
}

/**
 * Virtualized with TanStack Virtual: only the rows near the viewport are in the DOM,
 * so a 1000-message chat renders as fast as a 10-message one. Row 0 is the intro header.
 */
export function MessageList() {
  const t = useT();
  const messages = useChatStore((s) => s.messages);
  const typing = useChatStore((s) => s.strangerTyping);
  const stranger = useChatStore((s) => s.stranger);
  const status = useChatStore((s) => s.status);
  const endReason = useChatStore((s) => s.endReason);
  const seenId = useChatStore((s) => s.seenId);
  const byId = new Map(messages.map((m) => [m.id, m]));
  const strangerName = stranger?.nickname ?? t("Stranger");

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  // Scrolled up: show a "new messages" button. readUpTo = message count when you were last at the bottom.
  const [away, setAway] = useState(false);
  const [readUpTo, setReadUpTo] = useState(0);
  const messagesRef = useRef(messages);
  useLayoutEffect(() => {
    messagesRef.current = messages;
  });

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual returns non-memoizable functions; that's expected.
  const virtualizer = useVirtualizer({
    count: messages.length + 1,
    getScrollElement: () => scrollRef.current,
    estimateSize: (i) => (i === 0 ? 120 : 48),
    getItemKey: (i) => (i === 0 ? "intro" : messages[i - 1]!.id),
    overscan: 8,
    paddingStart: 16,
  });

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  // Track whether the reader is at the bottom; only then do new messages pull the view down.
  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_THRESHOLD;
    atBottom.current = bottom;
    if (bottom === away) setAway(!bottom);
    if (bottom || !away) setReadUpTo(messagesRef.current.length);
  };

  const jumpToLatest = () => {
    atBottom.current = true;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  };
  const unread = away ? messages.slice(Math.min(readUpTo, messages.length)).filter((m) => m.from === "stranger").length : 0;

  // "Seen" goes under your latest message they've seen, until they reply.
  let seenShown: string | null = null;
  if (seenId) {
    const idx = messages.findIndex((m) => m.id === seenId);
    if (idx !== -1 && !messages.slice(idx + 1).some((m) => m.from === "stranger")) seenShown = seenId;
  }

  // Your own new message always scrolls to the bottom.
  const last = messages.at(-1);
  useEffect(() => {
    if (last?.from === "me") atBottom.current = true;
    if (atBottom.current) scrollToBottom();
  }, [last?.id, last?.from, typing, status, scrollToBottom]);

  // Rows get measured after they render and change height (reactions, replies): stay pinned while at the bottom.
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const ro = new ResizeObserver(() => atBottom.current && scrollToBottom());
    ro.observe(content);
    return () => ro.disconnect();
  }, [scrollToBottom]);

  const jumpTo = useCallback(
    (id: string) => {
      const index = messagesRef.current.findIndex((m) => m.id === id);
      if (index === -1) return;
      atBottom.current = false;
      virtualizer.scrollToIndex(index + 1, { align: "center" });
      // Wait for the row to mount/measure, then flash it.
      setTimeout(() => {
        document
          .getElementById(`msg-${id}`)
          ?.animate([{ filter: "brightness(1.35)" }, { filter: "none" }], { duration: 900, easing: "ease-out" });
      }, 120);
    },
    [virtualizer],
  );

  return (
    <JumpToMessageContext value={jumpTo}>
      <div className="relative h-full">
      <div
      ref={scrollRef}
      onScroll={onScroll}
      role="log"
      aria-label={t("Messages")}
      aria-live="off"
      tabIndex={0}
      className="scrollbar-thin h-full overflow-y-auto px-1 pb-6 outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-2xl"
    >
        <div ref={contentRef}>
          <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
            {virtualizer.getVirtualItems().map((row) => {
              const m = row.index === 0 ? null : messages[row.index - 1]!;
              const i = row.index - 1;
              return (
                <div
                  key={row.key}
                  data-index={row.index}
                  ref={virtualizer.measureElement}
                  className="absolute top-0 left-0 w-full"
                  style={{ transform: `translateY(${row.start}px)` }}
                >
                  {m ? (
                    <MessageBubble
                      message={m}
                      first={i === 0 || messages[i - 1]!.from !== m.from}
                      last={i === messages.length - 1 || messages[i + 1]!.from !== m.from}
                      live={status === "chatting"}
                      strangerName={strangerName}
                      strangerAnimal={stranger?.animal}
                      repliedTo={m.replyTo ? (byId.get(m.replyTo) ?? null) : undefined}
                      seen={m.id === seenShown}
                    />
                  ) : (
                    <ChatIntro />
                  )}
                </div>
              );
            })}
          </div>

          <AnimatePresence>{typing && status === "chatting" && <TypingIndicator animal={stranger?.animal} />}</AnimatePresence>

          <AnimatePresence>
            {status === "ended" && endReason && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="mt-8 flex flex-col items-center pb-4 text-center"
              >
                <EndedIllustration className="max-w-sm" />
                <h3 className="mt-4 text-lg font-medium tracking-tight">{t(ENDED_COPY[endReason].title)}</h3>
                <p className="mt-1 max-w-xs text-sm text-muted-foreground">{t(ENDED_COPY[endReason].text)}</p>
                {endReason !== "reported" && endReason !== "connection-lost" && <RateChat />}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {away && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
            <Hint label={t("Jump to latest")} side="top">
            <motion.button
              type="button"
              onClick={jumpToLatest}
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.9 }}
              transition={spring.snappy}
              aria-label={
                unread > 0
                  ? t(unread === 1 ? "{count} new message, jump to latest" : "{count} new messages, jump to latest", { count: unread })
                  : t("Jump to latest message")
              }
              className={
                unread > 0
                  ? "pointer-events-auto flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-lg shadow-brand/30"
                  : "glass pointer-events-auto grid size-9 place-items-center rounded-full shadow-lg shadow-black/10"
              }
            >
              <ArrowDownIcon className="size-4" />
              {unread > 0 && t(unread === 1 ? "{count} new message" : "{count} new messages", { count: unread })}
            </motion.button>
            </Hint>
          </div>
        )}
      </AnimatePresence>
      </div>
    </JumpToMessageContext>
  );
}
