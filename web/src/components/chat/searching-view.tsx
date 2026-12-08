"use client";

import { HomeIcon, SearchIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MatchPreferencesDialog } from "@/components/chat/match-preferences-dialog";
import { NoOneIllustration } from "@/components/chat/no-one-illustration";
import { SearchingIllustration } from "@/components/chat/searching-illustration";
import { Chip, GradientButton } from "@/components/kit";
import { Button, buttonVariants } from "@/components/ui/button";
import type { SkipAction } from "@/hooks/use-skip";
import { useT } from "@/lib/i18n";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/stores/chat-store";

/** After this long without a match, tell the user nobody is around (they stay in the queue). */
const PATIENCE_MS = 25_000;

/** Waiting state: "searching the crowd", then a friendly "no one's around" if it takes too long. */
export function SearchingView({ skip }: { skip: SkipAction }) {
  const t = useT();
  const connectError = useChatStore((s) => s.connectError);
  const connected = useChatStore((s) => s.connected);
  const unreachable = connectError && !connected;
  const interests = useChatStore((s) => s.interests);

  const [attempt, setAttempt] = useState(0);
  const [nobody, setNobody] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setNobody(true), PATIENCE_MS);
    return () => clearTimeout(t);
  }, [attempt]);

  const keepLooking = () => {
    setNobody(false);
    setAttempt((a) => a + 1);
  };

  const view = unreachable ? "offline" : nobody ? "nobody" : "searching";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.04, filter: "blur(8px)", transition: { duration: 0.18, ease: ease.out } }}
      transition={{ duration: 0.5, ease: ease.out }}
      className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: ease.out }}
          className="flex w-full flex-col items-center"
        >
          {view === "searching" ? (
            <>
              <SearchingIllustration className="max-w-xs" />
              <h2 className="mt-8 text-xl font-medium tracking-tight">{t("Finding someone for you")}</h2>
              <p className="mt-2 max-w-xs text-sm text-muted-foreground">{t("Hang tight, this only takes a moment.")}</p>
              {interests.length > 0 && (
                <div className="mt-4 flex max-w-sm flex-wrap items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  {t("Looking for people into")}
                  {interests.map((i) => (
                    <Chip key={i} size="sm">
                      #{i}
                    </Chip>
                  ))}
                </div>
              )}
              <MatchPreferencesDialog variant="link" className="mt-3" />
              <Button variant="ghost" onClick={skip.run} className="mt-4 rounded-full px-4 text-muted-foreground">
                {t("Cancel")}
              </Button>
            </>
          ) : (
            <>
              <NoOneIllustration className="max-w-xs" />
              <h2 className="mt-6 text-xl font-medium tracking-tight">
                {view === "offline" ? t("Can't reach the server") : t("No one's around right now")}
              </h2>
              <p className="mt-2 max-w-xs text-sm text-muted-foreground">
                {view === "offline"
                  ? t("Check your connection. We'll keep trying in the background.")
                  : t("It's a little quiet. Keep looking, or come back in a bit when more people are online.")}
              </p>
              <div className="mt-8 flex items-center gap-2">
                {view === "nobody" && (
                  <GradientButton onClick={keepLooking} className="h-11 rounded-full px-5">
                    <SearchIcon /> {t("Keep looking")}
                  </GradientButton>
                )}
                <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "h-11 rounded-full px-5")}>
                  <HomeIcon /> {t("Back home")}
                </Link>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
