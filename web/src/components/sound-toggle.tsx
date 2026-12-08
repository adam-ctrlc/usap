"use client";

import { Volume2Icon, VolumeXIcon } from "lucide-react";
import { Hint } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useChatStore } from "@/stores/chat-store";

export function SoundToggle() {
  const t = useT();
  const muted = useChatStore((s) => s.muted);
  const toggle = useChatStore((s) => s.toggleMuted);
  return (
    <Hint label={muted ? t("Unmute sounds") : t("Mute sounds")}>
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={muted ? t("Unmute sounds") : t("Mute sounds")}
      className="rounded-full"
    >
      {muted ? <VolumeXIcon className="size-4" /> : <Volume2Icon className="size-4" />}
    </Button>
    </Hint>
  );
}
