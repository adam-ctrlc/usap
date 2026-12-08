"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, SplitText, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/**
 * Reveals text character-by-character with GSAP SplitText.
 * Hidden until the animation starts so there's no flash of un-animated text.
 */
export function SplitReveal({
  text,
  as: Tag = "span",
  className,
  delay = 0,
  stagger = 0.025,
}: {
  text: string;
  as?: "span" | "h1" | "h2" | "h3" | "p";
  className?: string;
  delay?: number;
  stagger?: number;
}) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (prefersReducedMotion()) {
        gsap.set(el, { autoAlpha: 1 });
        return;
      }
      gsap.set(el, { autoAlpha: 1 });
      const split = SplitText.create(el, {
        type: "words,chars",
        mask: "words",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.chars, {
            yPercent: 110,
            rotate: 8,
            opacity: 0,
            duration: 0.9,
            ease: "expo.out",
            stagger,
            delay,
          }),
      });
      return () => split.revert();
    },
    { scope: ref, dependencies: [text] },
  );

  return (
    <Tag ref={ref as never} className={cn("invisible", className)}>
      {text}
    </Tag>
  );
}
