"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/** People silhouettes; the magnifier visits them in this order. */
const PEOPLE = [
  { x: 70, y: 78 },
  { x: 250, y: 70 },
  { x: 160, y: 150 },
  { x: 66, y: 168 },
  { x: 262, y: 168 },
  { x: 160, y: 52 },
];

function Person({ x, y, className, ...rest }: { x: number; y: number; className?: string } & React.SVGProps<SVGGElement>) {
  return (
    <g transform={`translate(${x} ${y})`} className={className} {...rest}>
      <circle cx="0" cy="-9" r="11" />
      <path d="M-19 20 a19 17 0 0 1 38 0 z" />
    </g>
  );
}

/** A magnifying glass that glides between people, lighting each one up (GSAP timeline). */
export function SearchingIllustration({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const lens = "[data-lens]";
      const start = PEOPLE[0]!;
      gsap.set(lens, { x: start.x, y: start.y });
      gsap.from("[data-person]", { scale: 0, opacity: 0, transformOrigin: "50% 50%", stagger: 0.07, duration: 0.5, ease: "back.out(2)" });
      if (prefersReducedMotion()) return;

      const tl = gsap.timeline({ repeat: -1, delay: 0.5 });
      PEOPLE.forEach((p, i) => {
        tl.to(lens, { x: p.x, y: p.y, duration: 0.9, ease: "power2.inOut" })
          .to(`[data-hit="${i}"]`, { opacity: 1, duration: 0.25 }, "-=0.15")
          .to(lens, { scale: 1.08, transformOrigin: "50% 50%", duration: 0.18, yoyo: true, repeat: 1, ease: "power1.inOut" }, "<")
          .to(`[data-hit="${i}"]`, { opacity: 0, duration: 0.4 }, "+=0.35");
      });
    },
    { scope: ref },
  );

  return (
    <svg ref={ref} viewBox="0 0 330 220" fill="none" aria-hidden className={cn("h-auto w-full", className)}>
      {/* the crowd */}
      {PEOPLE.map((p, i) => (
        <g key={i} data-person>
          <Person x={p.x} y={p.y} className="fill-muted-foreground/25" />
          <Person x={p.x} y={p.y} className="fill-primary opacity-0" data-hit={i} />
        </g>
      ))}

      {/* magnifying glass, centered on its lens */}
      <g data-lens>
        <circle cx="0" cy="0" r="30" className="fill-primary/10 stroke-primary" strokeWidth="5" />
        <path d="M21 21 L40 40" className="stroke-primary" strokeWidth="9" strokeLinecap="round" />
        <path d="M-14 -16 a20 20 0 0 1 14 -6" className="stroke-primary-foreground/70 dark:stroke-white/50" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
