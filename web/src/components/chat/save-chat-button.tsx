"use client";

import { DownloadIcon } from "lucide-react";
import { toast } from "sonner";
import { Hint } from "@/components/kit";
import { useT } from "@/lib/i18n";
import { buildTranscript, downloadTranscript } from "@/lib/transcript";
import { useChatStore } from "@/stores/chat-store";

/** Download this conversation as a text file. It's saved only on your device. */
export function SaveChatButton() {
  const t = useT();
  const hasMessages = useChatStore((s) => s.messages.some((m) => m.status === "sent"));
  if (!hasMessages) return null;

  const save = () => {
    const { messages, stranger, me } = useChatStore.getState();
    downloadTranscript(buildTranscript(messages, stranger?.nickname ?? t("Stranger"), me?.nickname));
    toast.success(t("Chat saved to your device"));
  };

  return (
    <Hint label={t("Save this chat")}>
      <button
        type="button"
        aria-label={t("Save this chat")}
        onClick={save}
        className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
      >
        <DownloadIcon className="size-4" />
      </button>
    </Hint>
  );
}
