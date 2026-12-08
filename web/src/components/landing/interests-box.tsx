"use client";

import { PlusIcon, TagIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, useSyncExternalStore } from "react";
import { ActionInput, Chip } from "@/components/kit";
import { useT } from "@/lib/i18n";
import { MAX_INTERESTS, normalizeInterest, savedPrefs, STARTER_INTERESTS } from "@/lib/saved-prefs";

/** Optional interests on the home page, so they're set before matching starts. Collapsed by default. */
export function InterestsBox() {
  const raw = useSyncExternalStore(savedPrefs.subscribe, savedPrefs.snapshot, () => null);
  const interests = savedPrefs.interestsFrom(raw);
  const t = useT();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");

  const add = (value: string) => {
    const interest = normalizeInterest(value);
    if (!interest || interests.includes(interest) || interests.length >= MAX_INTERESTS) return;
    savedPrefs.setInterests([...interests, interest]);
  };
  const remove = (interest: string) => savedPrefs.setInterests(interests.filter((i) => i !== interest));
  const full = interests.length >= MAX_INTERESTS;
  const suggestions = STARTER_INTERESTS.filter((i) => !interests.includes(i)).slice(0, 6);

  return (
    <div className="flex w-full max-w-sm flex-col items-center">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors outline-none hover:bg-primary/10 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring"
        >
          <TagIcon className="size-3.5 shrink-0" />
          <span className="truncate">
            {interests.length > 0
              ? t("Your interests: {list}", { list: interests.map((i) => "#" + i).join(" ") })
              : t("Add interests (optional)")}
          </span>
        </button>
      ) : (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          transition={{ duration: 0.25 }}
          className="w-full overflow-hidden"
        >
          <div className="flex flex-col items-center gap-2.5 p-1">
            <ActionInput
              glass
              autoFocus
              value={draft}
              onValueChange={setDraft}
              onSubmit={() => {
                add(draft);
                setDraft("");
              }}
              actionLabel={t("Add interest")}
              placeholder={full ? t("That's the maximum (8)") : t("Add an interest, like music")}
              disabled={full}
              maxLength={24}
              className="w-full"
            />
            {interests.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5">
                <AnimatePresence initial={false}>
                  {interests.map((i) => (
                    <Chip key={i} animated onRemove={() => remove(i)} removeLabel={t("Remove {interest}", { interest: i })}>
                      #{i}
                    </Chip>
                  ))}
                </AnimatePresence>
              </div>
            )}
            {!full && suggestions.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5">
                {suggestions.map((s) => (
                  <Chip key={s} variant="outline" size="sm" onClick={() => add(s)}>
                    <PlusIcon className="size-3" /> {s}
                  </Chip>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">{t("We'll try to match you with someone who likes the same things.")}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
