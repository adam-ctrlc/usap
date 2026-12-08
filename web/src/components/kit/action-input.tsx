"use client";

import { PlusIcon, type LucideIcon } from "lucide-react";
import { Hint } from "@/components/kit/hint";
import { cn } from "@/lib/utils";

/**
 * Pill input with its round action button inside, on the right (same look as the chat composer).
 * Enter or the button submits.
 */
export function ActionInput({
  value,
  onValueChange,
  onSubmit,
  actionLabel,
  actionIcon: Icon = PlusIcon,
  placeholder,
  disabled,
  maxLength,
  glass = false,
  autoFocus,
  className,
  "aria-label": ariaLabel,
}: {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  /** Tooltip + accessible name of the button, e.g. "Add interest". */
  actionLabel: string;
  actionIcon?: LucideIcon;
  placeholder?: string;
  disabled?: boolean;
  maxLength?: number;
  /** Frosted background, for use on page backgrounds instead of inside cards. */
  glass?: boolean;
  autoFocus?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const canSubmit = !disabled && value.trim().length > 0;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) onSubmit();
      }}
      className={cn("relative", className)}
    >
      <input
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        maxLength={maxLength}
        autoFocus={autoFocus}
        aria-label={ariaLabel ?? placeholder}
        className={cn(
          "h-11 w-full rounded-full border border-input bg-transparent pr-12 pl-4 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-60",
          glass && "glass shadow-lg shadow-black/5",
        )}
      />
      <Hint label={actionLabel} side="top">
        <button
          type="submit"
          disabled={!canSubmit}
          aria-label={actionLabel}
          className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-md shadow-brand/30 transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring active:scale-90 disabled:scale-90 disabled:opacity-40 disabled:shadow-none"
        >
          <Icon className="size-4" />
        </button>
      </Hint>
    </form>
  );
}
