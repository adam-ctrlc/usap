"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Magnetic } from "./magnetic";

export const gradientButtonVariants = cva(
  "group/gb relative inline-flex items-center justify-center gap-2 overflow-hidden bg-gradient-brand font-semibold text-white shadow-lg shadow-brand/30 transition-[transform,box-shadow,opacity] duration-200 outline-none select-none hover:shadow-xl hover:shadow-brand/40 focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      size: {
        sm: "h-8 rounded-lg px-3 text-sm",
        md: "h-9 rounded-xl px-4 text-sm",
        lg: "h-13 rounded-2xl px-6 text-base [&_svg]:size-5",
      },
    },
    defaultVariants: { size: "md" },
  },
);

type GradientButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof gradientButtonVariants> & {
    /** Light sweep across the button. */
    shimmer?: boolean;
    /** Button follows the cursor a little (GSAP). */
    magnetic?: boolean;
  };

/** Primary call-to-action in brand gradient. Use for the single most important action on a screen. */
export function GradientButton({ className, size, shimmer = false, magnetic = false, children, ...props }: GradientButtonProps) {
  const button = (
    <button className={cn(gradientButtonVariants({ size }), magnetic && "w-full", className)} {...props}>
      {shimmer && (
        <span
          aria-hidden
          className="absolute inset-0 animate-shimmer bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.35)_50%,transparent_75%)] bg-[length:200%_100%]"
        />
      )}
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
  return magnetic ? <Magnetic strength={0.15}>{button}</Magnetic> : button;
}
