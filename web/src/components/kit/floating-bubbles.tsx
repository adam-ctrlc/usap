"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Bubble = {
  /** position in % of the viewport */
  x: number;
  y: number;
  /** "dots" = typing bubble, "lines" = a short message */
  kind: "dots" | "lines";
  side: "left" | "right";
  scale: number;
  tone: "brand" | "glass";
  hideOnMobile?: boolean;
};

const BUBBLES: Bubble[] = [
  { x: 8, y: 22, kind: "lines", side: "left", scale: 1, tone: "glass" },
  { x: 14, y: 68, kind: "dots", side: "left", scale: 0.9, tone: "brand", hideOnMobile: true },
  { x: 80, y: 18, kind: "dots", side: "right", scale: 0.85, tone: "brand" },
  { x: 84, y: 60, kind: "lines", side: "right", scale: 1.1, tone: "glass", hideOnMobile: true },
  { x: 70, y: 84, kind: "lines", side: "left", scale: 0.8, tone: "glass" },
  { x: 24, y: 88, kind: "dots", side: "right", scale: 0.75, tone: "glass", hideOnMobile: true },
];

/** Decorative chat bubbles that drift around the edges of the screen (GSAP). */
export function FloatingBubbles({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const items = gsap.utils.toArray<HTMLElement>("[data-bubble]");
      if (prefersReducedMotion()) {
        gsap.set(items, { autoAlpha: 1 });
        return;
      }
      gsap.fromTo(
        items,
        { autoAlpha: 0, scale: 0.4, y: 30 },
        { autoAlpha: 1, scale: 1, y: 0, duration: 1.1, ease: "back.out(1.8)", stagger: 0.12, delay: 0.6 },
      );
      items.forEach((el) => {
        gsap.to(el, {
          y: gsap.utils.random(-22, 22),
          x: gsap.utils.random(-14, 14),
          rotate: gsap.utils.random(-6, 6),
          duration: gsap.utils.random(4, 7),
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
          delay: 1.6,
        });
      });
      gsap.to("[data-dot]", {
        y: -3,
        opacity: 1,
        duration: 0.45,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        stagger: { each: 0.15, repeat: -1, yoyo: true },
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} aria-hidden className={cn("pointer-events-none absolute inset-0", className)}>
      {BUBBLES.map((b, i) => (
        <div
          key={i}
          data-bubble
          className={cn("invisible absolute", b.hideOnMobile && "hidden sm:block")}
          style={{ left: `${b.x}%`, top: `${b.y}%`, scale: b.scale }}
        >
          <div
            className={cn(
              "flex items-center gap-1.5 rounded-3xl px-4 py-3 shadow-xl backdrop-blur-md",
              b.side === "left" ? "rounded-bl-md" : "rounded-br-md",
              b.tone === "brand"
                ? "bg-gradient-brand shadow-brand/30"
                : "border border-white/40 bg-white/50 shadow-black/5 dark:border-white/10 dark:bg-white/8",
            )}
          >
            {b.kind === "dots" ? (
              [0, 1, 2].map((d) => (
                <span
                  key={d}
                  data-dot
                  className={cn("size-2 rounded-full opacity-50", b.tone === "brand" ? "bg-white" : "bg-foreground/50")}
                />
              ))
            ) : (
              <div className="flex flex-col gap-1.5 py-0.5">
                <span className={cn("h-2 w-20 rounded-full", b.tone === "brand" ? "bg-white/80" : "bg-foreground/20")} />
                <span className={cn("h-2 w-12 rounded-full", b.tone === "brand" ? "bg-white/60" : "bg-foreground/12")} />
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
