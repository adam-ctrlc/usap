"use client";

import { motion } from "motion/react";
import { InstallButton } from "@/components/install-button";
import { LanguageToggle } from "@/components/language-toggle";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function SiteHeader({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: ease.out }}
      className={cn("mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6", className)}
    >
      <Logo />
      <div className="flex items-center gap-1 sm:gap-2">
        <InstallButton />
        {children}
        <LanguageToggle />
        <ThemeToggle />
      </div>
    </motion.header>
  );
}
