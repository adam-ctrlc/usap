"use client";

import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getLocale } from "@/lib/i18n";
import "@/lib/pwa";

// Note: the chat store (and socket.io) is deliberately NOT imported here, so pages without chat
// don't download it. useChatSocket() rehydrates persisted prefs when the chat mounts.
export function Providers({ children }: { children: React.ReactNode }) {
  // The language choice lives on this device; tell the browser (and screen readers) which one is in use.
  useEffect(() => {
    document.documentElement.lang = getLocale();
  }, []);
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          {children}
          <Toaster position="top-center" richColors />
        </TooltipProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
