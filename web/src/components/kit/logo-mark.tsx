import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * usap mark: two overlapping speech bubbles on the brand tile. Same artwork as app/icon.svg.
 * Inside a `group`, hovering nudges the bubbles apart and the typing dots bounce.
 */
export function LogoMark({ className }: { className?: string }) {
  const gid = useId();
  const fill = `url(#${gid})`;
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden className={cn("size-8", className)}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2f7cf6" />
          <stop offset="1" stopColor="#22c3ee" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={fill} />
      <g fill="#fff" opacity=".5" className="transition-transform duration-300 group-hover:-translate-x-[2px] group-hover:-translate-y-[2px]">
        <rect x="10" y="12" width="31" height="22" rx="11" />
        <path d="M15 30 L12.5 40 L24 33 Z" />
      </g>
      <g className="transition-transform duration-300 group-hover:translate-x-[2px] group-hover:translate-y-[2px]">
        <path
          d="M34 26 h8 a11 11 0 0 1 0 22 h-0.5 l7.5 7 l-13.5 -7 h-1.5 a11 11 0 0 1 0 -22 z"
          fill="#fff"
          stroke={fill}
          strokeWidth="3"
          paintOrder="stroke"
          strokeLinejoin="round"
        />
        {[31.5, 38.5, 45.5].map((cx, i) => (
          <circle
            key={cx}
            cx={cx}
            cy="37"
            r="2.6"
            fill="#2f7cf6"
            className="group-hover:animate-typing-dot"
            style={{ animationDelay: `${i * 0.15}s`, transformBox: "fill-box", transformOrigin: "center" }}
          />
        ))}
      </g>
    </svg>
  );
}
