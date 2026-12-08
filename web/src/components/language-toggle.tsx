"use client";

import { Hint } from "@/components/kit";
import { setLocale, useLocale } from "@/lib/i18n";

/** EN / FIL switch for the app's own text. The labels are always in the language you'd switch to. */
export function LanguageToggle() {
  const locale = useLocale();
  const next = locale === "fil" ? "en" : "fil";
  return (
    <Hint label={locale === "fil" ? "Switch to English" : "Gamitin sa Filipino"}>
      <button
        type="button"
        onClick={() => setLocale(next)}
        aria-label={locale === "fil" ? "Switch to English" : "Gamitin sa Filipino"}
        className="grid h-9 min-w-9 place-items-center rounded-full px-2 text-xs font-semibold tracking-wide text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
      >
        {locale === "fil" ? "FIL" : "EN"}
      </button>
    </Hint>
  );
}
