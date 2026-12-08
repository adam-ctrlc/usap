import type { Transition, Variants } from "motion/react";

/** Shared motion presets so every animation feels like the same product. */
export const ease = {
  out: [0.22, 1, 0.36, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
};

export const spring = {
  snappy: { type: "spring", stiffness: 500, damping: 30 } satisfies Transition,
  bouncy: { type: "spring", stiffness: 400, damping: 14 } satisfies Transition,
  soft: { type: "spring", stiffness: 300, damping: 26 } satisfies Transition,
};

export const stagger = (staggerChildren = 0.08, delayChildren = 0.1): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren, delayChildren } },
});

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: ease.out } },
};

/** Pop in/out - chips, badges, small tokens. */
export const pop = {
  initial: { opacity: 0, scale: 0.6 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.6 },
  transition: spring.snappy,
};
