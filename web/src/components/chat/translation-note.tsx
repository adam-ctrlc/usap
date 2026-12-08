"use client";

import { LanguagesIcon, LoaderCircleIcon } from "lucide-react";
import { useT } from "@/lib/i18n";
import { languageLabel } from "@/lib/locale";
import { cn } from "@/lib/utils";
import type { Translation } from "@/stores/chat-store";

const linkBtn = "rounded font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

/** Small caption under a stranger's message: "See translation" / "Translating..." / "Translated from X · Show original". */
export function TranslationNote({
  translation,
  from,
  onTranslate,
  onShowOriginal,
  className,
}: {
  translation?: Translation;
  /** Detected language of the message, when known. */
  from?: string;
  onTranslate: () => void;
  onShowOriginal: () => void;
  className?: string;
}) {
  const t = useT();
  const base = cn("flex items-center gap-1 px-1 text-[11px] text-muted-foreground", className);

  if (translation?.status === "loading") {
    const pct = translation.progress !== undefined && translation.progress < 1 ? Math.round(translation.progress * 100) : null;
    return (
      <span className={base} role="status">
        <LoaderCircleIcon className="size-3 animate-spin" />
        {pct !== null ? t("Downloading the language pack ({pct}%)", { pct }) : t("Translating...")}
      </span>
    );
  }
  if (translation?.status === "done" && translation.showing) {
    return (
      <span className={base}>
        <LanguagesIcon className="size-3 shrink-0" /> {t("Translated from {language} on your device.", { language: languageLabel(translation.from) })}
        <button type="button" onClick={onShowOriginal} className={linkBtn}>
          {t("Show original")}
        </button>
      </span>
    );
  }
  return (
    <span className={base}>
      <LanguagesIcon className="size-3 shrink-0" />
      {from && <>{languageLabel(from)}.</>}
      <button type="button" onClick={onTranslate} className={linkBtn}>
        {t("See translation")}
      </button>
    </span>
  );
}
