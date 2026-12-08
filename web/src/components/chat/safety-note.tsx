"use client";

import { LinkIcon, ShieldAlertIcon, UserRoundXIcon } from "lucide-react";
import { useT } from "@/lib/i18n";
import { PERSONAL_INFO_LABEL, type PersonalInfoKind } from "@/lib/personal-info";
import { cn } from "@/lib/utils";

/** Small caption above a message with a link or personal info. Same look for both sides of the chat. */
export function SafetyNote({ kind, mine, className }: { kind: "link" | PersonalInfoKind; mine: boolean; className?: string }) {
  const t = useT();
  const Icon = kind === "link" ? (mine ? LinkIcon : ShieldAlertIcon) : UserRoundXIcon;
  const text =
    kind === "link"
      ? mine
        ? t("You shared a link. It won't be clickable for them.")
        : t("Careful with links from strangers. This one isn't clickable.")
      : mine
        ? t("You shared {thing}. Strangers can save and share it.", { thing: t(PERSONAL_INFO_LABEL[kind]) })
        : t("This looks like {thing}. Never share yours with someone you just met.", { thing: t(PERSONAL_INFO_LABEL[kind]) });
  return (
    <span role="note" className={cn("mb-1 flex items-center gap-1 px-1 text-[11px] text-muted-foreground", className)}>
      <Icon className="size-3 shrink-0" />
      {text}
    </span>
  );
}
