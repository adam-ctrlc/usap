"use client";

import { MonitorDownIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Hint } from "@/components/kit/hint";
import { Button } from "@/components/ui/button";
import { installPrompt } from "@/lib/pwa";

/** "Install app": only shows when the browser says usap can be installed. */
export function InstallButton() {
  const available = useSyncExternalStore(installPrompt.subscribe, installPrompt.available, () => false);
  if (!available) return null;
  return (
    <Hint label="Install app">
    <Button
      variant="ghost"
      size="icon"
      onClick={() => void installPrompt.show()}
      aria-label="Install usap as an app"
      className="rounded-full"
    >
      <MonitorDownIcon className="size-4" />
    </Button>
    </Hint>
  );
}
