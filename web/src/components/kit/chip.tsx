"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { XIcon } from "lucide-react";
import { motion } from "motion/react";
import { pop } from "@/lib/motion";
import { cn } from "@/lib/utils";

export const chipVariants = cva(
  "inline-flex items-center gap-1 rounded-full font-medium whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        brand: "bg-primary/15 text-primary",
        outline: "border border-border/70 text-muted-foreground hover:border-primary/50 hover:text-foreground",
        muted: "bg-muted/70 text-muted-foreground",
      },
      size: {
        sm: "px-2 py-0.5 text-xs",
        md: "px-2.5 py-0.5 text-xs",
      },
    },
    defaultVariants: { variant: "brand", size: "md" },
  },
);

type ChipProps = VariantProps<typeof chipVariants> & {
  children: React.ReactNode;
  className?: string;
  /** Pop in/out + layout animation. Wrap a list in <AnimatePresence> for exit animations. */
  animated?: boolean;
  /** Delay for the entrance animation (seconds). */
  delay?: number;
  /** Makes the whole chip a button. */
  onClick?: () => void;
  /** Shows a trailing x button. */
  onRemove?: () => void;
  removeLabel?: string;
};

/** Tag / interest / suggestion token. One component for every chip in the app. */
export function Chip({ variant, size, className, children, animated, delay = 0, onClick, onRemove, removeLabel }: ChipProps) {
  const motionProps = animated
    ? { layout: true, ...pop, transition: { ...pop.transition, delay } }
    : {};
  const classes = cn(chipVariants({ variant, size }), onRemove && "pr-1", className);

  const content = (
    <>
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? "Remove"}
          className="grid size-4 place-items-center rounded-full transition-colors hover:bg-current/20"
        >
          <XIcon className="size-3" />
        </button>
      )}
    </>
  );

  if (onClick) {
    return (
      <motion.button type="button" onClick={onClick} whileHover={{ y: -2 }} whileTap={{ scale: 0.92 }} className={classes} {...motionProps}>
        {content}
      </motion.button>
    );
  }
  return (
    <motion.span className={classes} {...motionProps}>
      {content}
    </motion.span>
  );
}
