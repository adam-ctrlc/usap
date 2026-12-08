import { AnimalIcon } from "@/lib/animals";
import { cn } from "@/lib/utils";

/** Anonymous animal avatar, like Google Docs' anonymous viewers. tone "stranger" = gradient, "me" = soft blue. */
export function StrangerAvatar({
  animal,
  tone = "stranger",
  className,
}: {
  animal?: string | null;
  tone?: "stranger" | "me";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full",
        tone === "stranger" ? "bg-gradient-brand text-white" : "bg-primary/15 text-primary ring-1 ring-primary/30",
        className,
      )}
    >
      <AnimalIcon animal={animal} className="size-[55%]" strokeWidth={2} />
    </div>
  );
}
