"use client";

import { CopyIcon, EllipsisIcon, LanguagesIcon, PencilIcon, ReplyIcon, Trash2Icon, Undo2Icon } from "lucide-react";
import { toast } from "sonner";
import { ReactionPicker } from "@/components/chat/reaction-picker";
import { Hint } from "@/components/kit";
import { useT } from "@/lib/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Reaction } from "@/lib/socket-events";
import { cn } from "@/lib/utils";
import type { UiMessage } from "@/stores/chat-store";

const iconBtn =
  "grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-muted";

/** Messenger-style hover actions next to a bubble: react, reply, more (edit / unsend / remove for you / copy). */
export function MessageActions({
  message,
  live,
  onReact,
  onReply,
  onUnsend,
  onEdit,
  onRemove,
  canTranslate = false,
  translated = false,
  onTranslate,
  onShowOriginal,
}: {
  message: UiMessage;
  /** Chat still running: react/reply/unsend allowed. */
  live: boolean;
  onReact: (reaction: Reaction | null) => void;
  onReply: () => void;
  onUnsend: () => void;
  onEdit: () => void;
  onRemove: () => void;
  /** The browser can translate on-device and this is a stranger's message. */
  canTranslate?: boolean;
  /** The translation is currently shown. */
  translated?: boolean;
  onTranslate?: () => void;
  onShowOriginal?: () => void;
}) {
  const t = useT();
  const mine = message.from === "me";
  const sent = message.status === "sent";
  const usable = live && sent && !message.unsent;

  return (
    <div
      className={cn(
        "flex items-center gap-0.5 opacity-0 transition-opacity group-hover/msg:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100 [@media(hover:none)]:opacity-70",
        mine && "flex-row-reverse",
      )}
    >
      {usable && <ReactionPicker current={message.reactions.me} onPick={onReact} />}
      {usable && (
        <Hint label={t("Reply")} side="top">
          <button type="button" aria-label={t("Reply")} onClick={onReply} className={iconBtn}>
            <ReplyIcon className="size-4" />
          </button>
        </Hint>
      )}
      <DropdownMenu>
        <Hint label={t("More")} side="top">
          <DropdownMenuTrigger aria-label={t("More")} className={iconBtn}>
            <EllipsisIcon className="size-4" />
          </DropdownMenuTrigger>
        </Hint>
        <DropdownMenuContent side="top" align={mine ? "end" : "start"} className="min-w-48 rounded-xl">
          {!message.unsent && (
            <DropdownMenuItem
              onClick={() => {
                void navigator.clipboard.writeText(message.text);
                toast.success(t("Copied"));
              }}
            >
              <CopyIcon /> {t("Copy text")}
            </DropdownMenuItem>
          )}
          {canTranslate && (
            <DropdownMenuItem onClick={translated ? onShowOriginal : onTranslate}>
              <LanguagesIcon /> {translated ? t("Show original") : t("Translate")}
            </DropdownMenuItem>
          )}
          {mine && usable && (
            <DropdownMenuItem onClick={onEdit}>
              <PencilIcon /> {t("Edit")}
            </DropdownMenuItem>
          )}
          {mine && usable && (
            <DropdownMenuItem onClick={onUnsend}>
              <Undo2Icon /> {t("Unsend for everyone")}
            </DropdownMenuItem>
          )}
          {!message.unsent && <DropdownMenuSeparator />}
          <DropdownMenuItem variant="destructive" onClick={onRemove}>
            <Trash2Icon /> {t("Remove for you")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
