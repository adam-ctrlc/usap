"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { EndedIllustration } from "@/components/chat/ended-illustration";
import { JumpToMessageContext } from "@/components/chat/jump-context";
import { MessageBubble } from "@/components/chat/message-bubble";
import { StrangerAvatar } from "@/components/chat/stranger-avatar";
import { TypingIndicator } from "@/components/chat/typing-indicator";
import { Chip } from "@/components/kit";
import { spring } from "@/lib/motion";
import { useChatStore, type LocalEndReason } from "@/stores/chat-store";

const ENDED_COPY: Record<LocalEndReason, { title: string; text: string }> = {
  "you-left": { title: "You left the chat", text: "Ready for another conversation?" },
  "stranger-left": { title: "Stranger left the chat", text: "No worries, there are plenty more people to meet." },
  "stranger-disconnected": { title: "Stranger disconnected", text: "Looks like they lost connection. Find someone new below." },
  "connection-lost": { title: "Connection lost", text: "Check your internet, then find someone new." },
  reported: { title: "You reported this stranger", text: "Thanks for keeping usap safe. You won't be matched with them again." },
};

/** How close to the bottom (px) still counts as "at the bottom" for auto-scrolling. */
const STICK_THRESHOLD = 120;

/** "You're X, chatting with Y" header with both animal avatars. */
function ChatIntro() {
  const stranger = useChatStore((s) => s.stranger);
  const me = useChatStore((s) => s.me);
  const common = useChatStore((s) => s.commonInterests);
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
        You&apos;re <span className="font-medium text-primary">{me?.nickname ?? "anonymous"}</span>, chatting with{" "}
        <span className="font-medium text-foreground">{stranger?.nickname ?? "Stranger"}</span>. Say hi!
      </p>
      {common.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1 text-xs text-muted-foreground">
          You both like
          {common.map((c, i) => (
            <Chip key={c} size="sm" animated delay={0.2 + i * 0.06}>
              #{c}
            </Chip>
          ))}
        </div>
      )}
    </motion.div>
  );
}

/**
 * Virtualized with TanStack Virtual: only the rows near the viewport are in the DOM,
 * so a 1000-message chat renders as fast as a 10-message one. Row 0 is the intro header.
 */
export function MessageList() {
  const messages = useChatStore((s) => s.messages);
  const typing = useChatStore((s) => s.strangerTyping);
  const stranger = useChatStore((s) => s.stranger);
  const status = useChatStore((s) => s.status);
  const endReason = useChatStore((s) => s.endReason);
  const byId = new Map(messages.map((m) => [m.id, m]));
  const strangerName = stranger?.nickname ?? "Stranger";

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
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
    if (el) atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_THRESHOLD;
  };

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
      <div ref={scrollRef} onScroll={onScroll} className="scrollbar-thin h-full overflow-y-auto px-1 pb-6">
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
                <h3 className="mt-4 text-lg font-medium tracking-tight">{ENDED_COPY[endReason].title}</h3>
                <p className="mt-1 max-w-xs text-sm text-muted-foreground">{ENDED_COPY[endReason].text}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </JumpToMessageContext>
  );
}
