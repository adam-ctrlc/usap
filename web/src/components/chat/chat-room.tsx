"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef } from "react";
import { ChatTopBar } from "@/components/chat/chat-top-bar";
import { Composer } from "@/components/chat/composer";
import { LiveAnnouncer } from "@/components/chat/live-announcer";
import { MatchPreferencesDialog } from "@/components/chat/match-preferences-dialog";
import { RulesView } from "@/components/chat/rules-view";
import { MessageList } from "@/components/chat/message-list";
import { SearchingView } from "@/components/chat/searching-view";
import { PageShell } from "@/components/kit";
import { SiteHeader } from "@/components/site-header";
import { NotificationToggle } from "@/components/notification-toggle";
import { SoundToggle } from "@/components/sound-toggle";
import { useChatSocket } from "@/hooks/use-chat-socket";
import { usePresence } from "@/hooks/use-presence";
import { useSeenReceipts } from "@/hooks/use-seen-receipts";
import { useSkip } from "@/hooks/use-skip";
import { useUnreadTitle } from "@/hooks/use-unread-title";
import { prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { ease } from "@/lib/motion";
import { RULES_VERSION, useChatStore } from "@/stores/chat-store";

export function ChatRoom() {
  useChatSocket();
  useUnreadTitle();
  useSeenReceipts();
  usePresence();
  const skip = useSkip();
  const needsRules = useChatStore((s) => s.hydrated && s.rulesAccepted < RULES_VERSION);

  const status = useChatStore((s) => s.status);
  const matchedAt = useChatStore((s) => s.matchedAt);
  const rootRef = useRef<HTMLDivElement>(null);

  const inChat = status === "chatting" || status === "ended";

  // A small burst of confetti when you get matched.
  useGSAP(
    () => {
      if (!matchedAt || prefersReducedMotion()) return;
      // Loaded on first match instead of with the page.
      void import("canvas-confetti").then(({ default: confetti }) =>
        confetti({
        particleCount: 50,
        spread: 70,
        startVelocity: 30,
        origin: { y: 0.2 },
        colors: ["#3b82f6", "#22d3ee", "#60a5fa", "#ffffff"],
        disableForReducedMotion: true,
        }),
      );
    },
    { dependencies: [matchedAt], scope: rootRef },
  );

  return (
    <PageShell className="h-dvh min-h-0 overflow-hidden">
      <SiteHeader>
        {!needsRules && <MatchPreferencesDialog />}
        <NotificationToggle />
        <SoundToggle />
      </SiteHeader>

      <LiveAnnouncer />
      <main ref={rootRef} className="relative mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-3 pb-4 sm:px-6 sm:pb-6">
        <AnimatePresence mode="wait">
          {inChat ? (
            <motion.div
              key={`chat-${matchedAt}`}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.5, ease: ease.out }}
              className="flex min-h-0 flex-1 flex-col gap-3"
            >
              <ChatTopBar skip={skip} />
              <div className="min-h-0 flex-1">
                <MessageList />
              </div>
              <Composer />
            </motion.div>
          ) : needsRules ? (
            <motion.div key="rules" className="relative flex-1">
              <RulesView />
            </motion.div>
          ) : (
            <motion.div key="search" className="relative flex-1" exit={{ opacity: 0, transition: { duration: 0.12 } }}>
              <SearchingView skip={skip} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </PageShell>
  );
}
