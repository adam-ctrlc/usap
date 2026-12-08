import { cn } from "@/lib/utils";
import { FloatingBubbles } from "./floating-bubbles";

/** Full-height page frame on a plain background. `bubbles` adds the floating chat bubbles (hero screens). */
export function PageShell({
  className,
  bubbles = false,
  children,
}: {
  className?: string;
  bubbles?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("relative isolate flex min-h-dvh flex-col bg-background", className)}>
      {bubbles && (
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <FloatingBubbles />
        </div>
      )}
      {children}
    </div>
  );
}
