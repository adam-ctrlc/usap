"use client";

import { motion } from "motion/react";
import { StrangerAvatar } from "@/components/chat/stranger-avatar";
import { useT } from "@/lib/i18n";
import { spring } from "@/lib/motion";

export function TypingIndicator({ animal }: { animal?: string }) {
  const t = useT();
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.12 } }}
      transition={spring.snappy}
      className="mt-4 flex origin-bottom-left items-center gap-2"
      aria-label={t("Stranger is typing")}
    >
      <StrangerAvatar animal={animal} className="size-8" />
      <div className="flex items-center gap-1 rounded-[1.25rem] border border-border/60 bg-card px-4 py-3.5">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-1.5 rounded-full bg-muted-foreground"
            animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
          />
        ))}
      </div>
    </motion.div>
  );
}
