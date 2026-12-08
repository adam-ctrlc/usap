"use client";

import { HistoryIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { UiMessage } from "@/stores/chat-store";

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

/** "Edited" label above a bubble. Click it to see every earlier version of the message. */
export function EditHistory({ message, mine }: { message: UiMessage; mine: boolean }) {
  const t = useT();
  const versions = [
    ...(message.history ?? []).map((v, i) => ({ ...v, label: i === 0 ? t("Original") : t("Edit {n}", { n: i }) })),
    { text: message.text, at: message.editedAt ?? message.ts, label: t("Now") },
  ].reverse();

  return (
    <Popover>
      <PopoverTrigger
        className="mb-0.5 rounded px-1 text-[11px] text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={t("Edited. See edit history")}
      >
        {t("Edited")}
      </PopoverTrigger>
      <PopoverContent side="top" align={mine ? "end" : "start"} className="w-72 gap-0 rounded-2xl p-0">
        <div className="flex items-center gap-2 border-b border-border/60 px-4 py-2.5 text-sm font-medium">
          <HistoryIcon className="size-4 text-muted-foreground" /> {t("Edit history")}
        </div>
        <ol className="max-h-72 overflow-y-auto p-2">
          {versions.map((v, i) => (
            <li key={i} className={cn("rounded-xl px-2.5 py-2", i === 0 && "bg-muted/60")}>
              <div className="mb-0.5 flex justify-between text-[11px] text-muted-foreground">
                <span className={cn(i === 0 && "font-medium text-foreground")}>{v.label}</span>
                <time dateTime={new Date(v.at).toISOString()} className="tabular-nums">
                  {timeFormat.format(v.at)}
                </time>
              </div>
              <p className={cn("text-sm break-words whitespace-pre-wrap", i > 0 && "text-muted-foreground")}>{v.text}</p>
            </li>
          ))}
        </ol>
      </PopoverContent>
    </Popover>
  );
}
