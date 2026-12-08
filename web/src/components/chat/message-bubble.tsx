"use client";

import { AlertCircleIcon, ReplyIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { memo, useState } from "react";
import { useJumpToMessage } from "@/components/chat/jump-context";
import { EditHistory } from "@/components/chat/edit-history";
import { SafetyNote } from "@/components/chat/safety-note";
import { TranslationNote } from "@/components/chat/translation-note";
import { MessageActions } from "@/components/chat/message-actions";
import { ReactionsDialog } from "@/components/chat/reactions-dialog";
import { StrangerAvatar } from "@/components/chat/stranger-avatar";
import { useT } from "@/lib/i18n";
import { hasLink, splitLinks } from "@/lib/links";
import { personalInfoIn } from "@/lib/personal-info";
import { myLanguage, translationSupported } from "@/lib/translate";
import { spring } from "@/lib/motion";
import type { Reaction } from "@/lib/socket-events";
import { cn } from "@/lib/utils";
import { useChatStore, type UiMessage } from "@/stores/chat-store";

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

/** `first`/`last` = position inside a run of messages from the same sender (shapes the corners, shows the avatar). */
export const MessageBubble = memo(function MessageBubble({
  message,
  first,
  last,
  live,
  strangerName,
  strangerAnimal,
  repliedTo,
  seen = false,
}: {
  message: UiMessage;
  first: boolean;
  last: boolean;
  live: boolean;
  strangerName: string;
  strangerAnimal?: string;
  /** The message this one replies to (null = no longer in the list). */
  repliedTo?: UiMessage | null;
  /** The stranger has seen this message (shown under your latest seen one). */
  seen?: boolean;
}) {
  const t = useT();
  // Store actions are stable references, so memo() isn't broken by fresh callbacks each render.
  const react = useChatStore((s) => s.react);
  const setReplyingTo = useChatStore((s) => s.setReplyingTo);
  const unsend = useChatStore((s) => s.unsend);
  const setEditingId = useChatStore((s) => s.setEditingId);
  const beingEdited = useChatStore((s) => s.editingId === message.id);
  const removeForMe = useChatStore((s) => s.removeForMe);
  const translation = useChatStore((s) => s.translations[message.id]);
  const translatableFrom = useChatStore((s) => s.translatable[message.id]);
  const translateMessage = useChatStore((s) => s.translateMessage);
  const showOriginal = useChatStore((s) => s.showOriginal);
  const onTranslate = () => void translateMessage(message.id);
  const onShowOriginal = () => showOriginal(message.id);
  const onReact = (reaction: Reaction | null) => react(message.id, reaction);
  const onReply = () => setReplyingTo(message.id);
  const onUnsend = () => unsend(message.id);
  const onEdit = () => setEditingId(message.id);
  const onJumpTo = useJumpToMessage();
  // Rows mount/unmount as you scroll (virtualized), so only animate messages that just arrived.
  const [animateIn] = useState(() => Date.now() - message.receivedAt < 1500);
  // "Remove for you": play the collapse first, then drop it from the store.
  const [leaving, setLeaving] = useState(false);
  const onRemove = () => setLeaving(true);
  const mine = message.from === "me";
  const failed = message.status === "failed";
  const showingTranslation = translation?.status === "done" && translation.showing && !message.unsent;
  const parts = splitLinks(showingTranslation ? translation.text : message.text);
  const withLink = !message.unsent && hasLink(message.text);
  const personalInfo = message.unsent ? null : personalInfoIn(message.text);
  const canTranslate = !mine && !message.unsent && translationSupported();
  const reactions = [message.reactions.stranger, message.reactions.me].filter(Boolean) as Reaction[];
  const uniqueReactions = [...new Set(reactions)];
  const canReact = live && message.status === "sent" && !message.unsent;

  const replyLabel = message.replyTo
    ? mine
      ? repliedTo?.from === "me"
        ? t("You replied to yourself")
        : t("You replied to {name}", { name: strangerName })
      : repliedTo?.from === "stranger"
        ? t("{name} replied to themself", { name: strangerName })
        : t("{name} replied to you", { name: strangerName })
    : null;
  const replySnippet = !repliedTo ? t("Message removed") : repliedTo.unsent ? t("Message unsent") : repliedTo.text;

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
      {personalInfo && <SafetyNote kind={personalInfo} mine={mine} />}
      {withLink && <SafetyNote kind="link" mine={mine} />}
      {beingEdited && !message.unsent ? (
        <span className="mb-0.5 px-1 text-[11px] text-primary">{t("Editing...")}</span>
      ) : (
        message.edited && !message.unsent && <EditHistory message={message} mine={mine} />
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
              {mine ? t("You unsent a message") : t("{name} unsent a message", { name: strangerName })}
            </motion.div>
          ) : (
            <motion.div
              key="bubble"
              exit={{ opacity: 0, scale: 0.4, filter: "blur(8px)", y: -6, transition: { duration: 0.28, ease: "easeIn" } }}
              lang={showingTranslation ? myLanguage() : undefined}
              onDoubleClick={() => canReact && onReact(message.reactions.me === "love" ? null : "love")}
              className={cn(
                "relative px-4 py-2 text-[0.95rem] leading-relaxed break-words whitespace-pre-wrap",
                "rounded-[1.25rem]",
                mine
                  ? cn("origin-bottom-right bg-primary text-primary-foreground", !first && "rounded-tr-md", !last && "rounded-br-md")
                  : cn("origin-bottom-left border border-border/60 bg-card text-card-foreground", !first && "rounded-tl-md", !last && "rounded-bl-md"),
                message.status === "sending" && "opacity-70",
                beingEdited && "ring-2 ring-primary/50 ring-offset-2 ring-offset-background",
                failed && "bg-destructive/15 text-destructive",
              )}
            >
              {parts.map((p, i) =>
                p.link ? (
                  // Deliberately NOT an <a>: links in chat are never clickable.
                  <span
                    key={i}
                    title={t("Links are disabled in chat for your safety")}
                    className={cn(
                      "cursor-not-allowed rounded px-0.5 underline decoration-dotted underline-offset-2",
                      mine ? "bg-white/15" : "bg-foreground/10",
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
            onEdit={onEdit}
            onRemove={onRemove}
            canTranslate={canTranslate}
            translated={showingTranslation}
            onTranslate={onTranslate}
            onShowOriginal={onShowOriginal}
          />
        )}
        {message.status !== "sending" && (
          <time
            dateTime={new Date(message.ts).toISOString()}
            className="shrink-0 px-1 text-[11px] whitespace-nowrap text-muted-foreground tabular-nums opacity-0 transition-opacity group-hover/msg:opacity-100 [@media(hover:none)]:hidden"
          >
            {timeFormat.format(message.ts)}
          </time>
        )}
      </div>

      {canTranslate && (translatableFrom || translation) && (
        <TranslationNote
          translation={translation}
          from={translatableFrom}
          onTranslate={onTranslate}
          onShowOriginal={onShowOriginal}
          className={reactions.length > 0 ? "mt-4" : "mt-1"}
        />
      )}

      <AnimatePresence>
        {seen && mine && !message.unsent && (
          <motion.span
            key="seen"
            initial={{ opacity: 0, y: -2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={cn("flex items-center gap-1 px-1 text-[11px] text-muted-foreground", reactions.length > 0 ? "mt-4" : "mt-1")}
          >
            <StrangerAvatar animal={strangerAnimal} className="size-3.5" /> {t("Seen")}
          </motion.span>
        )}
      </AnimatePresence>

      {failed && (
        <span className="mt-1 flex items-center gap-1 px-1 text-[11px] text-destructive">
          <AlertCircleIcon className="size-3" /> {t("Not sent")}
        </span>
      )}
    </motion.div>
  );
});
