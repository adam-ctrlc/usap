"use client";

import { BellIcon, BellOffIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Hint } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { notificationsSupported, requestNotificationPermission } from "@/lib/notify";
import { useChatStore } from "@/stores/chat-store";

const noop = () => () => {};

/** Bell in the header: notify me when I'm matched or messaged while usap is in another tab. */
export function NotificationToggle() {
  const t = useT();
  const on = useChatStore((s) => s.notify);
  const setNotify = useChatStore((s) => s.setNotify);
  const supported = useSyncExternalStore(noop, notificationsSupported, () => false);
  if (!supported) return null;

  const toggle = async () => {
    if (on) return setNotify(false);
    const permission = await requestNotificationPermission();
    if (permission === "granted") {
      setNotify(true);
      toast.success(t("We'll let you know when you're matched or get a message in another tab."));
    } else {
      toast.error(t("Notifications are blocked. You can allow them in your browser's site settings."));
    }
  };

  const label = on ? t("Turn off notifications") : t("Notify me in other tabs");
  return (
    <Hint label={label}>
      <Button variant="ghost" size="icon" onClick={toggle} aria-label={label} className="rounded-full">
        {on ? <BellIcon className="size-4" /> : <BellOffIcon className="size-4" />}
      </Button>
    </Hint>
  );
}
