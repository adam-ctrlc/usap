"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const SPOTS = [
  { x: 70, y: 112 },
  { x: 165, y: 92 },
  { x: 260, y: 112 },
];

/** Empty dashed outlines where people should be, and a magnifier swaying around with a "?" (GSAP). */
export function NoOneIllustration({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      gsap.from("[data-spot]", { opacity: 0, y: 10, stagger: 0.1, duration: 0.6, ease: "power2.out" });
      gsap.from("[data-lens]", { opacity: 0, scale: 0.6, transformOrigin: "50% 50%", duration: 0.7, ease: "back.out(2)", delay: 0.2 });
      if (prefersReducedMotion()) return;
      gsap
        .timeline({ repeat: -1, yoyo: true, delay: 0.8 })
        .to("[data-lens]", { x: -70, rotate: -10, duration: 1.6, ease: "sine.inOut" })
        .to("[data-lens]", { x: 70, rotate: 10, duration: 3.2, ease: "sine.inOut" });
      gsap.to("[data-question]", { y: -4, duration: 0.7, ease: "sine.inOut", repeat: -1, yoyo: true });
    },
    { scope: ref },
  );

  return (
    <svg ref={ref} viewBox="0 0 330 220" fill="none" aria-hidden className={cn("h-auto w-full", className)}>
      <ellipse cx="165" cy="190" rx="120" ry="9" className="fill-foreground/5" />

      {SPOTS.map((s, i) => (
        <g key={i} data-spot transform={`translate(${s.x} ${s.y})`} className="stroke-muted-foreground/35" strokeWidth="2.5" strokeDasharray="5 6" strokeLinecap="round">
          <circle cx="0" cy="-12" r="14" />
          <path d="M-24 26 a24 21 0 0 1 48 0 z" />
        </g>
      ))}

      {/* magnifier sits in front of the middle spot and sways left/right */}
      <g transform="translate(165 100)">
        <g data-lens>
          <circle cx="0" cy="0" r="36" className="fill-background stroke-primary" strokeWidth="6" />
          <circle cx="0" cy="0" r="36" className="fill-primary/10" />
          <path d="M26 26 L50 50" className="stroke-primary" strokeWidth="11" strokeLinecap="round" />
          <g data-question className="stroke-primary" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-9 -9 a9 9 0 1 1 13 8 c-3 2 -4 4 -4 8" />
            <path d="M0 16 L0 16.5" />
          </g>
        </g>
      </g>
    </svg>
  );
}
