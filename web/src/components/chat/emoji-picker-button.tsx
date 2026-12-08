"use client";

import { LoaderCircleIcon, SmileIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { preconnect } from "react-dom";
import { Hint } from "@/components/kit";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const loadPanel = () => import("@/components/chat/emoji-picker-panel");
const EmojiPickerPanel = dynamic(loadPanel, {
  ssr: false,
  loading: () => (
    <div className="grid h-[22rem] place-items-center text-muted-foreground">
      <LoaderCircleIcon className="size-5 animate-spin" />
    </div>
  ),
});

/** Smiley button that opens a searchable emoji picker. Stays open so you can pick several. */
export function EmojiPickerButton({ onPick, disabled, className }: { onPick: (emoji: string) => void; disabled?: boolean; className?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);

  // Warm up while idle: connect to the emoji CDN and fetch the picker code before the first click.
  preconnect("https://cdn.jsdelivr.net", { crossOrigin: "anonymous" });
  useEffect(() => {
    if (disabled) return;
    const id = requestIdleCallback(() => void loadPanel(), { timeout: 3000 });
    return () => cancelIdleCallback(id);
  }, [disabled]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Hint label={t("Emoji")} side="top">
      <PopoverTrigger
        disabled={disabled}
        aria-label={t("Add emoji")}
        // Start downloading the picker as soon as the pointer/focus gets near it.
        onPointerEnter={() => void loadPanel()}
        onFocus={() => void loadPanel()}
        className={cn(
          "grid size-9 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 data-popup-open:bg-muted data-popup-open:text-primary",
          className,
        )}
      >
        <SmileIcon className="size-5" />
      </PopoverTrigger>
      </Hint>
      <PopoverContent side="top" align="end" sideOffset={12} className="w-[21rem] gap-0 overflow-hidden rounded-2xl p-0">
        <EmojiPickerPanel onPick={onPick} />
      </PopoverContent>
    </Popover>
  );
}
