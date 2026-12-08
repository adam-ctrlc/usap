"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Frosted card used for every surface. `spotlight` adds a soft brand glow that follows the cursor.
 */
export function GlassCard({
  className,
  spotlight = false,
  children,
  onPointerMove,
  ref: externalRef,
  ...props
}: React.ComponentProps<"div"> & { spotlight?: boolean }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const setRef = (node: HTMLDivElement | null) => {
    ref.current = node;
    if (typeof externalRef === "function") externalRef(node);
    else if (externalRef) externalRef.current = node;
  };

  return (
    <div
      ref={setRef}
      onPointerMove={(e) => {
        if (spotlight && ref.current) {
          const r = ref.current.getBoundingClientRect();
          ref.current.style.setProperty("--mx", `${e.clientX - r.left}px`);
          ref.current.style.setProperty("--my", `${e.clientY - r.top}px`);
        }
        onPointerMove?.(e);
      }}
      className={cn("glass group/glass relative rounded-3xl", className)}
      {...props}
    >
      {spotlight && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-500 group-hover/glass:opacity-100"
          style={{
            background:
              "radial-gradient(400px circle at var(--mx, 50%) var(--my, 50%), color-mix(in oklch, var(--brand) 14%, transparent), transparent 60%)",
          }}
        />
      )}
      {children}
    </div>
  );
}
