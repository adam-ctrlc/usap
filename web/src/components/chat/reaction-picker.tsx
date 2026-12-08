"use client";

import { SmilePlusIcon } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Hint } from "@/components/kit";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useT } from "@/lib/i18n";
import { REACTION_KEYS, REACTION_META, ReactionIcon } from "@/lib/reactions";
import type { Reaction } from "@/lib/socket-events";
import { cn } from "@/lib/utils";

/** Small button that opens a row of emoji reactions. */
export function ReactionPicker({ current, onPick }: { current?: Reaction; onPick: (reaction: Reaction | null) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Hint label={t("React")} side="top">
        <PopoverTrigger
          aria-label={t("React to message")}
          className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-muted"
        >
          <SmilePlusIcon className="size-4" />
        </PopoverTrigger>
      </Hint>
      <PopoverContent side="top" sideOffset={6} className="w-auto flex-row gap-0.5 rounded-full p-1">
        {REACTION_KEYS.map((key, i) => (
          <motion.button
            key={key}
            type="button"
            aria-label={t(REACTION_META[key].label)}
            title={t(REACTION_META[key].label)}
            initial={{ opacity: 0, y: 8, scale: 0.4 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 600, damping: 22, delay: i * 0.03 }}
            whileHover={{ scale: 1.25, y: -3 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              onPick(current === key ? null : key);
              setOpen(false);
            }}
            className={cn("grid size-10 place-items-center rounded-full", current === key && "bg-muted")}
          >
            <ReactionIcon reaction={key} className="text-2xl" />
          </motion.button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
