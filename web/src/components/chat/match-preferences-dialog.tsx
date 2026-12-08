"use client";

import { CheckIcon, ChevronDownIcon, GlobeIcon, MapPinIcon, PlusIcon, SlidersHorizontalIcon, TagIcon } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useRef, useState } from "react";
import { ActionInput, Chip, Hint } from "@/components/kit";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { detectLanguage, detectRegion, LANGUAGES, languageLabel, regionLabel } from "@/lib/locale";
import { MAX_INTERESTS, STARTER_INTERESTS } from "@/lib/saved-prefs";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/stores/chat-store";


/**
 * Who you'd like to meet: interests, language and "near me". All are preferences, never filters.
 * `variant="icon"` is the header button; `variant="link"` is the inline text button on the searching screen.
 */
export function MatchPreferencesDialog({ variant = "icon", className }: { variant?: "icon" | "link"; className?: string }) {
  const t = useT();
  const interests = useChatStore((s) => s.interests);
  const language = useChatStore((s) => s.language);
  const preferNearby = useChatStore((s) => s.preferNearby);
  const { addInterest, removeInterest, setLanguage, setPreferNearby } = useChatStore.getState();

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [trending, setTrending] = useState<string[]>([]);
  const before = useRef("");

  const snapshot = () => JSON.stringify(useChatStore.getState().interests) + useChatStore.getState().language + useChatStore.getState().preferNearby;

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      before.current = snapshot();
      api
        .trendingInterests()
        .then((r) => setTrending(r.interests.map((i) => i.interest)))
        .catch(() => setTrending([]));
      return;
    }
    // Changed while waiting for someone: search again with the new preferences.
    const s = useChatStore.getState();
    if (snapshot() !== before.current && (s.status === "searching" || s.status === "connecting")) s.startSearch();
  };

  const add = () => {
    addInterest(draft);
    setDraft("");
  };

  const suggestions = [...new Set([...trending, ...STARTER_INTERESTS])].filter((i) => !interests.includes(i)).slice(0, 10);
  const full = interests.length >= MAX_INTERESTS;
  const detected = t(languageLabel(detectLanguage()));
  const fromBrowser = t("{language} (from your browser)", { language: detected });
  const languageText = language === "any" ? t("Any language") : language ? t(languageLabel(language)) : fromBrowser;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {variant === "icon" ? (
        <Hint label={t("Match preferences")}>
          <DialogTrigger
            aria-label={t("Match preferences")}
            className={cn(
              "grid size-9 place-items-center rounded-full text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring",
              className,
            )}
          >
            <SlidersHorizontalIcon className="size-4" />
          </DialogTrigger>
        </Hint>
      ) : (
        <DialogTrigger
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-primary transition-colors outline-none hover:bg-primary/10 focus-visible:ring-3 focus-visible:ring-ring",
            className,
          )}
        >
          <SlidersHorizontalIcon className="size-3.5" />
          {interests.length > 0 ? t("Edit preferences") : t("Add interests")}
        </DialogTrigger>
      )}

      <DialogContent className="gap-5 rounded-2xl p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <SlidersHorizontalIcon className="size-4 text-primary" /> {t("Who would you like to meet?")}
          </DialogTitle>
          <DialogDescription>
            {t("These are preferences, not filters. If nobody matches, you'll still meet someone.")}
          </DialogDescription>
        </DialogHeader>

        <section className="grid gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-medium">
            <TagIcon className="size-3.5 text-muted-foreground" /> {t("Interests")}
          </h3>
          <ActionInput
            value={draft}
            onValueChange={setDraft}
            onSubmit={add}
            actionLabel={t("Add interest")}
            placeholder={full ? t("That's the maximum (8)") : t("Add an interest, like music")}
            aria-label={t("New interest")}
            disabled={full}
            maxLength={24}
          />
          {interests.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <AnimatePresence initial={false}>
                {interests.map((i) => (
                  <Chip key={i} animated onRemove={() => removeInterest(i)} removeLabel={t("Remove {interest}", { interest: i })}>
                    #{i}
                  </Chip>
                ))}
              </AnimatePresence>
            </div>
          )}
          {!full && suggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground">{t("Popular:")}</span>
              {suggestions.map((s) => (
                <Chip key={s} variant="outline" size="sm" onClick={() => addInterest(s)}>
                  <PlusIcon className="size-3" /> {s}
                </Chip>
              ))}
            </div>
          )}
        </section>

        <section className="grid gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-medium">
            <GlobeIcon className="size-3.5 text-muted-foreground" /> {t("Language")}
          </h3>
          <DropdownMenu>
            <DropdownMenuTrigger className="flex h-10 items-center justify-between rounded-full border border-input px-4 text-sm transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50">
              <span>{t("Prefer people who speak: {language}", { language: languageText })}</span>
              <ChevronDownIcon className="size-4 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-72 min-w-64 rounded-xl">
              <DropdownMenuRadioGroup value={language} onValueChange={(v) => setLanguage(String(v))}>
                <DropdownMenuRadioItem value="">{fromBrowser}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="any">{t("Any language")}</DropdownMenuRadioItem>
                <DropdownMenuSeparator />
                {LANGUAGES.map((l) => (
                  <DropdownMenuRadioItem key={l.code} value={l.code}>
                    {t(l.label)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </section>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-border p-3">
          <span className="flex items-start gap-2.5">
            <MapPinIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span className="grid gap-0.5">
              <span className="text-sm font-medium">{t("Prefer people in {region}", { region: t(regionLabel(detectRegion())) })}</span>
              <span className="text-xs text-muted-foreground">{t("Based on your time zone only. Your location is never shared.")}</span>
            </span>
          </span>
          <Switch checked={preferNearby} onCheckedChange={setPreferNearby} />
        </label>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)} className="h-10 rounded-full px-5">
            <CheckIcon /> {t("Done")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
