import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const dot = cva("relative inline-flex size-full rounded-full", {
  variants: {
    tone: {
      online: "bg-emerald-500",
      brand: "bg-gradient-brand",
      warning: "bg-amber-500",
      offline: "bg-muted-foreground",
    },
  },
  defaultVariants: { tone: "online" },
});

const ping = {
  online: "bg-emerald-400",
  brand: "bg-brand",
  warning: "bg-amber-400",
  offline: "",
} as const;

export function StatusDot({
  tone = "online",
  pulse = false,
  className,
}: VariantProps<typeof dot> & { pulse?: boolean; className?: string }) {
  const t = tone ?? "online";
  return (
    <span className={cn("relative flex size-2 shrink-0", className)}>
      {pulse && t !== "offline" && (
        <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-75", ping[t])} />
      )}
      <span className={dot({ tone: t })} />
    </span>
  );
}
