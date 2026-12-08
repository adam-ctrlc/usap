import { LinkIcon, ShieldAlertIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Small caption above a message that contains a link. Same look for both sides of the chat. */
export function LinkNote({ mine, className }: { mine: boolean; className?: string }) {
  const Icon = mine ? LinkIcon : ShieldAlertIcon;
  return (
    <span role="note" className={cn("mb-1 flex items-center gap-1 px-1 text-[11px] text-muted-foreground", className)}>
      <Icon className="size-3 shrink-0" />
      {mine ? "You shared a link. It won't be clickable for them." : "Careful with links from strangers. This one isn't clickable."}
    </span>
  );
}
