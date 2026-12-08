"use client";

import { Gamepad2Icon, Grid3x3Icon, SplitIcon } from "lucide-react";
import { Hint } from "@/components/kit";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/stores/chat-store";

/** Gamepad button inside the message box: invite the stranger to a mini game. */
export function GamesButton({ disabled, className }: { disabled?: boolean; className?: string }) {
  const t = useT();
  const busy = useChatStore((s) => s.game !== null);
  const inviteGame = useChatStore((s) => s.inviteGame);
  return (
    <DropdownMenu>
      <Hint label={busy ? t("A game is already open") : t("Play a game")} side="top">
        <DropdownMenuTrigger
          disabled={disabled || busy}
          aria-label={t("Play a game")}
          className={cn(
            "grid size-9 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 data-popup-open:bg-muted data-popup-open:text-primary",
            className,
          )}
        >
          <Gamepad2Icon className="size-5" />
        </DropdownMenuTrigger>
      </Hint>
      <DropdownMenuContent side="top" align="end" sideOffset={12} className="w-60 rounded-xl">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("Play together")}</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => inviteGame("would-you-rather")} className="items-start gap-2.5 py-2">
            <SplitIcon className="mt-0.5" />
            <span>
              <span className="block font-medium">{t("Would you rather")}</span>
              <span className="block text-xs text-muted-foreground">{t("Pick one of two. See if you match.")}</span>
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => inviteGame("tic-tac-toe")} className="items-start gap-2.5 py-2">
            <Grid3x3Icon className="mt-0.5" />
            <span>
              <span className="block font-medium">{t("Tic-tac-toe")}</span>
              <span className="block text-xs text-muted-foreground">{t("Three in a row wins.")}</span>
            </span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
