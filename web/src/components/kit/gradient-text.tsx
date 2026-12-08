import { cn } from "@/lib/utils";

/** Brand gradient text. `shimmer` slowly slides the gradient. */
export function GradientText({
  className,
  shimmer = true,
  ...props
}: React.ComponentProps<"span"> & { shimmer?: boolean }) {
  return <span className={cn("text-gradient", shimmer && "animate-shimmer", className)} {...props} />;
}
