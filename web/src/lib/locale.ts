/** Language + rough area, used only as soft matching preferences. */

export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "fil", label: "Filipino" },
  { code: "es", label: "Spanish" },
  { code: "pt", label: "Portuguese" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "id", label: "Indonesian" },
  { code: "vi", label: "Vietnamese" },
  { code: "th", label: "Thai" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "zh", label: "Chinese" },
  { code: "hi", label: "Hindi" },
  { code: "ar", label: "Arabic" },
  { code: "ru", label: "Russian" },
  { code: "tr", label: "Turkish" },
] as const;

/** "any" = no preference; "" = use the browser language. */
export type LanguagePref = string;

export function detectLanguage(): string {
  const code = (typeof navigator === "undefined" ? "en" : navigator.language).split("-")[0]!.toLowerCase();
  if (code === "tl") return "fil";
  return /^[a-z]{2,3}$/.test(code) ? code : "en";
}

export function languageLabel(code: string): string {
  const known = LANGUAGES.find((l) => l.code === code)?.label;
  if (known) return known;
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** The language actually sent to the server for a preference. */
export function resolveLanguage(pref: LanguagePref): string | undefined {
  if (pref === "any") return undefined;
  return pref || detectLanguage();
}

const REGION_LABELS: Record<string, string> = {
  America: "the Americas",
  Europe: "Europe",
  Asia: "Asia",
  Africa: "Africa",
  Australia: "Australia",
  Pacific: "the Pacific",
  Atlantic: "the Atlantic",
  Indian: "the Indian Ocean",
};

/** Continent-level area from the time zone ("Asia/Manila" -> "Asia"). Never more precise than that. */
export function detectRegion(): string | undefined {
  try {
    const area = Intl.DateTimeFormat().resolvedOptions().timeZone.split("/")[0];
    return area && area in REGION_LABELS ? area : undefined;
  } catch {
    return undefined;
  }
}

export const regionLabel = (region: string | undefined) => (region ? (REGION_LABELS[region] ?? region) : "your part of the world");
