"use client";

import { EmojiPicker } from "frimousse";
import { LoaderCircleIcon, SearchIcon } from "lucide-react";
import { useT } from "@/lib/i18n";

/** The picker itself (frimousse). Split out so it's only downloaded when the emoji button is used. */
export default function EmojiPickerPanel({ onPick }: { onPick: (emoji: string) => void }) {
  const t = useT();
  return (
    <EmojiPicker.Root onEmojiSelect={({ emoji }) => onPick(emoji)} columns={8} className="isolate flex h-[22rem] w-full flex-col">
      <div className="relative z-10 mx-2 mt-2">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <EmojiPicker.Search
          autoFocus
          placeholder={t("Search emoji")}
          className="h-9 w-full rounded-xl border [&::-webkit-search-cancel-button]:appearance-none border-input bg-background/60 pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring"
        />
      </div>
      <EmojiPicker.Viewport className="scrollbar-thin relative flex-1 outline-none">
        <EmojiPicker.Loading className="absolute inset-0 grid place-items-center text-muted-foreground">
          <LoaderCircleIcon className="size-5 animate-spin" />
        </EmojiPicker.Loading>
        <EmojiPicker.Empty className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">
          {t("No emoji found.")}
        </EmojiPicker.Empty>
        <EmojiPicker.List
          className="pb-2 select-none"
          components={{
            CategoryHeader: ({ category, ...props }) => (
              <div {...props} className="bg-popover px-3 pt-3 pb-1.5 text-xs font-medium text-muted-foreground">
                {category.label}
              </div>
            ),
            Row: ({ children, ...props }) => (
              <div {...props} className="scroll-my-1.5 px-1.5">
                {children}
              </div>
            ),
            Emoji: ({ emoji, ...props }) => (
              <button
                {...props}
                className="flex size-9 items-center justify-center rounded-lg text-xl transition-transform hover:scale-110 data-[active]:bg-muted"
              >
                {emoji.emoji}
              </button>
            ),
          }}
        />
      </EmojiPicker.Viewport>
    </EmojiPicker.Root>
  );
}
