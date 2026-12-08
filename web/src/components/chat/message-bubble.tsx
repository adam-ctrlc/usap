"use client";

import { AlertCircleIcon, LinkIcon, ReplyIcon, ShieldAlertIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { memo, useState } from "react";
import { useJumpToMessage } from "@/components/chat/jump-context";
import { MessageActions } from "@/components/chat/message-actions";
import { ReactionsDialog } from "@/components/chat/reactions-dialog";
import { StrangerAvatar } from "@/components/chat/stranger-avatar";
import { splitLinks } from "@/lib/links";
import { spring } from "@/lib/motion";
import type { Reaction } from "@/lib/socket-events";
import { cn } from "@/lib/utils";
import { useChatStore, type UiMessage } from "@/stores/chat-store";


/** `first`/`last` = position inside a run of messages from the same sender (shapes the corners, shows the avatar). */
export const MessageBubble = memo(function MessageBubble({
  message,
  first,
  last,
  live,
  strangerName,
  strangerAnimal,
  repliedTo,
}: {
  message: UiMessage;
  first: boolean;
  last: boolean;
  live: boolean;
  strangerName: string;
  strangerAnimal?: string;
  /** The message this one replies to (null = no longer in the list). */
  repliedTo?: UiMessage | null;
}) {
  // Store actions are stable references, so memo() isn't broken by fresh callbacks each render.
  const react = useChatStore((s) => s.react);
  const setReplyingTo = useChatStore((s) => s.setReplyingTo);
  const unsend = useChatStore((s) => s.unsend);
  const removeForMe = useChatStore((s) => s.removeForMe);
  const onReact = (reaction: Reaction | null) => react(message.id, reaction);
  const onReply = () => setReplyingTo(message.id);
  const onUnsend = () => unsend(message.id);
  const onJumpTo = useJumpToMessage();
  // Rows mount/unmount as you scroll (virtualized), so only animate messages that just arrived.
  const [animateIn] = useState(() => Date.now() - message.receivedAt < 1500);
  // "Remove for you": play the collapse first, then drop it from the store.
  const [leaving, setLeaving] = useState(false);
  const onRemove = () => setLeaving(true);
  const mine = message.from === "me";
  const failed = message.status === "failed";
  const parts = splitLinks(message.text);
  const withLink = !message.unsent && parts.some((p) => p.link);
  const reactions = [message.reactions.stranger, message.reactions.me].filter(Boolean) as Reaction[];
  const uniqueReactions = [...new Set(reactions)];
  const canReact = live && message.status === "sent" && !message.unsent;

  const replyLabel = message.replyTo
    ? mine
      ? repliedTo?.from === "me"
        ? "You replied to yourself"
        : `You replied to ${strangerName}`
      : repliedTo?.from === "stranger"
        ? `${strangerName} replied to themself`
        : `${strangerName} replied to you`
    : null;
  const replySnippet = !repliedTo ? "Message removed" : repliedTo.unsent ? "Message unsent" : repliedTo.text;

  return (
    <motion.div
      id={`msg-${message.id}`}
      initial={animateIn ? { opacity: 0, y: 12, scale: 0.92 } : false}
      animate={
        leaving
          ? { opacity: 0, scale: 0.8, height: 0, marginTop: 0, marginBottom: 0, transition: { duration: 0.25 } }
          : { opacity: 1, y: 0, scale: 1 }
      }
      onAnimationComplete={() => leaving && removeForMe(message.id)}
      transition={spring.snappy}
      className={cn(
        "flex flex-col scroll-my-24",
        mine ? "items-end" : "items-start pl-10",
        first ? "mt-4" : "mt-0.5",
        reactions.length > 0 && "mb-3",
      )}
    >
      {mine && withLink && (
        <span className="mb-1 flex items-center gap-1 px-1 text-[11px] text-muted-foreground">
          <LinkIcon className="size-3" /> You shared a link. It won&apos;t be clickable for them.
        </span>
      )}

      {replyLabel && (
        <div className={cn("flex max-w-[85%] flex-col sm:max-w-[72%]", mine ? "items-end" : "items-start")}>
          <span className="mb-0.5 flex items-center gap-1 px-1 text-[11px] text-muted-foreground">
            <ReplyIcon className="size-3" /> {replyLabel}
          </span>
          <button
            type="button"
            onClick={() => repliedTo && onJumpTo(repliedTo.id)}
            className={cn(
              "-mb-3 max-w-full truncate rounded-2xl bg-muted/70 px-3.5 pt-1.5 pb-4 text-left text-[0.85rem] text-muted-foreground transition-colors hover:bg-muted",
              (!repliedTo || repliedTo.unsent) && "italic",
            )}
          >
            {replySnippet}
          </button>
        </div>
      )}

      <div className={cn("group/msg relative flex max-w-[85%] items-center gap-1 sm:max-w-[72%]", mine && "flex-row-reverse")}>
        {!mine && last && (
          // A box exactly one bubble-line tall, pinned to the bottom: centered on one-line messages, bottom-aligned on long ones.
          <div className="absolute bottom-0 -left-10 flex h-[calc(1lh+1rem+2px)] items-center text-[0.95rem] leading-relaxed">
            <StrangerAvatar animal={strangerAnimal} className="size-8" />
          </div>
        )}

        <div className="relative min-w-0">
          <AnimatePresence mode="popLayout" initial={false}>
          {message.unsent ? (
            <motion.div
              key="unsent"
              initial={{ opacity: 0, scale: 0.85, filter: "blur(4px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              transition={{ delay: 0.18, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className={cn("rounded-[1.25rem] border border-dashed border-border px-4 py-2 text-[0.9rem] text-muted-foreground italic", mine ? "origin-right" : "origin-left")}
            >
              {mine ? "You unsent a message" : `${strangerName} unsent a message`}
            </motion.div>
          ) : (
            <motion.div
              key="bubble"
              exit={{ opacity: 0, scale: 0.4, filter: "blur(8px)", y: -6, transition: { duration: 0.28, ease: "easeIn" } }}
              onDoubleClick={() => canReact && onReact(message.reactions.me === "love" ? null : "love")}
              className={cn(
                "relative px-4 py-2 text-[0.95rem] leading-relaxed break-words whitespace-pre-wrap",
                "rounded-[1.25rem]",
                mine
                  ? cn("origin-bottom-right bg-primary text-primary-foreground", !first && "rounded-tr-md", !last && "rounded-br-md")
                  : cn("origin-bottom-left border border-border/60 bg-card text-card-foreground", !first && "rounded-tl-md", !last && "rounded-bl-md"),
                !mine && withLink && "border-amber-500/40",
                message.status === "sending" && "opacity-70",
                failed && "bg-destructive/15 text-destructive",
              )}
            >
              {parts.map((p, i) =>
                p.link ? (
                  // Deliberately NOT an <a>: links in chat are never clickable.
                  <span
                    key={i}
                    title="Links are disabled in chat for your safety"
                    className={cn(
                      "cursor-not-allowed rounded px-0.5 underline decoration-dotted underline-offset-2",
                      mine ? "bg-white/15" : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                    )}
                  >
                    {p.text}
                  </span>
                ) : (
                  <span key={i}>{p.text}</span>
                ),
              )}
            </motion.div>
          )}
          </AnimatePresence>

          {/* reaction badge: opens "who reacted" */}
          <AnimatePresence>
            {uniqueReactions.length > 0 && (
              <motion.div
                key={uniqueReactions.join("-")}
                initial={{ scale: 0, rotate: -25 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 600, damping: 15 }}
                className={cn("absolute -bottom-3.5 z-10", mine ? "left-2" : "right-2")}
              >
                <ReactionsDialog message={message} live={live} onRemoveMine={() => onReact(null)} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {message.status !== "sending" && (
          <MessageActions
            message={message}
            live={live}
            onReact={onReact}
            onReply={onReply}
            onUnsend={onUnsend}
            onRemove={onRemove}
          />
        )}
      </div>

      {!mine && withLink && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          role="note"
          className={cn(
            "flex max-w-[85%] items-start gap-1.5 rounded-xl bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-700 sm:max-w-[72%] dark:text-amber-300",
            reactions.length > 0 ? "mt-5" : "mt-1.5",
          )}
        >
          <ShieldAlertIcon className="mt-px size-3.5 shrink-0" />
          <span>
            Careful: don&apos;t open links from strangers. They can be scams, phishing or malware. Links here are not
            clickable.
          </span>
        </motion.div>
      )}

      {failed && (
        <span className="mt-1 flex items-center gap-1 px-1 text-[11px] text-destructive">
          <AlertCircleIcon className="size-3" /> Not sent
        </span>
      )}
    </motion.div>
  );
});
