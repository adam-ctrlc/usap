import { cn } from "@/lib/utils";

/** Thin horizontal rule with an optional centered label. Used for system lines in chat. */
export function Divider({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 text-xs text-muted-foreground", className)}>
      <span className="h-px flex-1 bg-border" />
      {children && <span className="flex shrink-0 items-center gap-1.5">{children}</span>}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
