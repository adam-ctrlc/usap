import { cn } from "@/lib/utils";

/** Tiny round separator between inline items (instead of a raw "middot" character). */
export function DotSeparator({ className }: { className?: string }) {
  return <span aria-hidden className={cn("inline-block size-1 rounded-full bg-muted-foreground/50 align-middle", className)} />;
}
