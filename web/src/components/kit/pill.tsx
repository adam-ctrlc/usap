import { cn } from "@/lib/utils";

/** Rounded glass pill for small inline status ("12 online", "people chatting..."). */
export function Pill({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium", className)}
      {...props}
    />
  );
}
