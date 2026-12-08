"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/** Two chat bubbles drifting apart with a broken line between them. Animates in with GSAP. */
export function EndedIllustration({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from("[data-left]", { x: 46, rotate: 6, transformOrigin: "50% 50%", duration: 1.1 })
        .from("[data-right]", { x: -46, rotate: -6, transformOrigin: "50% 50%", duration: 1.1 }, "<")
        .from("[data-link]", { opacity: 0, duration: 0.5 }, "-=0.5")
        .from("[data-spark]", { scale: 0, opacity: 0, transformOrigin: "50% 50%", stagger: 0.08, duration: 0.5, ease: "back.out(3)" }, "-=0.3");
      gsap.to("[data-left]", { y: -6, duration: 2.6, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 1.1 });
      gsap.to("[data-right]", { y: 6, duration: 2.9, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 1.1 });
    },
    { scope: ref },
  );

  return (
    <svg ref={ref} viewBox="0 0 360 220" fill="none" aria-hidden className={cn("h-auto w-full", className)}>
      {/* soft ground shadow */}
      <ellipse cx="180" cy="196" rx="130" ry="10" className="fill-foreground/5" />

      {/* broken connection */}
      <g data-link className="stroke-muted-foreground/40" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 10">
        <path d="M128 104 C150 92, 160 92, 168 100" />
        <path d="M192 100 C200 92, 210 92, 232 104" />
      </g>
      <g data-spark className="stroke-primary" strokeWidth="3" strokeLinecap="round">
        <path d="M180 82 L180 72" />
        <path d="M170 86 L163 79" />
        <path d="M190 86 L197 79" />
      </g>

      {/* left bubble (stranger) */}
      <g data-left>
        <path
          d="M30 62 a26 26 0 0 1 26 -26 h62 a26 26 0 0 1 26 26 v40 a26 26 0 0 1 -26 26 h-50 l-22 20 v-20 h0 a16 16 0 0 1 -16 -16 z"
          className="fill-card stroke-border"
          strokeWidth="2"
        />
        <rect x="52" y="64" width="70" height="9" rx="4.5" className="fill-muted-foreground/30" />
        <rect x="52" y="84" width="44" height="9" rx="4.5" className="fill-muted-foreground/20" />
      </g>

      {/* right bubble (you) */}
      <g data-right>
        <path
          d="M216 62 a26 26 0 0 1 26 -26 h62 a26 26 0 0 1 26 26 v50 a16 16 0 0 1 -16 16 v20 l-22 -20 h-50 a26 26 0 0 1 -26 -26 z"
          className="fill-primary"
        />
        <circle cx="252" cy="82" r="6" className="fill-primary-foreground/90" />
        <circle cx="273" cy="82" r="6" className="fill-primary-foreground/70" />
        <circle cx="294" cy="82" r="6" className="fill-primary-foreground/50" />
      </g>
    </svg>
  );
}
