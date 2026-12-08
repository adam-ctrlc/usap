"use client";

import { motion } from "motion/react";
import { fadeUp } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Small uppercase eyebrow + title, for page sections. Animates with parent `stagger` variants. */
export function SectionHeading({ eyebrow, title, className }: { eyebrow?: string; title: React.ReactNode; className?: string }) {
  return (
    <motion.div variants={fadeUp} className={cn("flex flex-col items-center gap-2 text-center", className)}>
      {eyebrow && <span className="text-xs font-medium tracking-[0.2em] text-primary uppercase">{eyebrow}</span>}
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
    </motion.div>
  );
}
