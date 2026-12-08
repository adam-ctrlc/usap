"use client";

import Link from "next/link";
import { LogoMark } from "@/components/kit";
import { useT } from "@/lib/i18n";

export function Logo() {
  const t = useT();
  return (
    <Link href="/" className="group flex items-center gap-2 font-semibold tracking-tight" aria-label={t("usap home")}>
      <LogoMark className="size-8 drop-shadow-[0_6px_14px_rgb(47_124_246/0.35)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" />
      <span className="text-lg">usap</span>
    </Link>
  );
}
