import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function IconTile({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <div className={cn("grid size-9 place-items-center rounded-xl bg-primary/15 text-primary", className)}>
      <Icon className="size-4.5" />
    </div>
  );
}
