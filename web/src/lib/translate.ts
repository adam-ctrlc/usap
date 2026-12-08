/**
 * On-device translation with the browser's built-in Translator + LanguageDetector APIs
 * (desktop Chrome/Edge). Messages never leave the device. Everywhere else, translation is simply hidden.
 */

type Availability = "available" | "downloadable" | "downloading" | "unavailable";
type Monitor = { addEventListener: (type: "downloadprogress", cb: (e: { loaded: number }) => void) => void };
type CreateOptions = { monitor?: (m: Monitor) => void };

interface TranslatorInstance {
  translate: (text: string) => Promise<string>;
}
interface TranslatorStatic {
  availability: (o: { sourceLanguage: string; targetLanguage: string }) => Promise<Availability>;
  create: (o: { sourceLanguage: string; targetLanguage: string } & CreateOptions) => Promise<TranslatorInstance>;
}
interface DetectorInstance {
  detect: (text: string) => Promise<{ detectedLanguage: string; confidence: number }[]>;
}
interface DetectorStatic {
  availability: () => Promise<Availability>;
  create: (o?: CreateOptions) => Promise<DetectorInstance>;
}

const api = () =>
  (typeof window === "undefined" ? {} : window) as { Translator?: TranslatorStatic; LanguageDetector?: DetectorStatic };

export const translationSupported = () => Boolean(api().Translator && api().LanguageDetector);

/** The language to translate into: the browser's UI language ("en-US" -> "en"). */
export const myLanguage = () => (typeof navigator === "undefined" ? "en" : navigator.language.split("-")[0]!.toLowerCase());

/** Too short or mostly emoji/links: detection would be a guess. */
const worthDetecting = (text: string) => (text.replace(/https?:\/\/\S+|www\.\S+/g, "").match(/\p{L}/gu)?.length ?? 0) >= 6;

/** No download progress for this long = give up. */
const STALL_MS = 45_000;

let detector: Promise<DetectorInstance> | null = null;
const translators = new Map<string, Promise<TranslatorInstance>>();

async function detect(text: string, allowDownload: boolean): Promise<string | null> {
  const Detector = api().LanguageDetector;
  if (!Detector || !worthDetecting(text)) return null;
  if (!detector) {
    const availability = await Detector.availability();
    if (availability === "unavailable" || (availability !== "available" && !allowDownload)) return null;
    detector = Detector.create().catch((e) => {
      detector = null;
      throw e;
    });
  }
  const [best] = await (await detector).detect(text);
  return best && best.detectedLanguage !== "und" && best.confidence >= 0.6 ? best.detectedLanguage : null;
}

/**
 * Background check when a message arrives (no click, so nothing gets downloaded):
 * returns the message's language if it differs from yours and can be translated right away or after a download.
 */
export async function translatableLanguage(text: string): Promise<string | null> {
  try {
    const Translator = api().Translator;
    const from = await detect(text, false);
    if (!Translator || !from || from === myLanguage()) return null;
    const availability = await Translator.availability({ sourceLanguage: from, targetLanguage: myLanguage() });
    return availability === "unavailable" ? null : from;
  } catch {
    return null;
  }
}

export type TranslateResult =
  | { ok: true; text: string; from: string }
  | { ok: false; reason: "unsupported" | "same-language" | "unknown-language" | "failed" };

/** Translate after a click (so language packs may download). `onProgress` gets 0..1 while downloading. */
export async function translateText(text: string, knownFrom: string | undefined, onProgress?: (p: number) => void): Promise<TranslateResult> {
  const Translator = api().Translator;
  if (!Translator) return { ok: false, reason: "unsupported" };
  try {
    const from = knownFrom ?? (await detect(text, true));
    if (!from) return { ok: false, reason: "unknown-language" };
    const to = myLanguage();
    if (from === to) return { ok: false, reason: "same-language" };
    const options = { sourceLanguage: from, targetLanguage: to };
    if ((await Translator.availability(options)) === "unavailable") return { ok: false, reason: "unsupported" };
    const key = from + ">" + to;
    let lastProgress = Date.now();
    let translator = translators.get(key);
    if (!translator) {
      translator = Translator.create({
        ...options,
        monitor: (m) =>
          m.addEventListener("downloadprogress", (e) => {
            lastProgress = Date.now();
            onProgress?.(e.loaded);
          }),
      });
      translators.set(key, translator);
      translator.catch(() => translators.delete(key));
    }
    // A language-pack download can stall (offline, blocked): give up instead of "Translating..." forever.
    let timer: ReturnType<typeof setInterval> | undefined;
    const stalled = new Promise<never>((_, reject) => {
      timer = setInterval(() => {
        if (Date.now() - lastProgress > STALL_MS) {
          translators.delete(key);
          reject(new Error("stalled"));
        }
      }, 1000);
    });
    try {
      const ready = await Promise.race([translator, stalled]);
      return { ok: true, text: await ready.translate(text), from };
    } finally {
      clearInterval(timer);
    }
  } catch {
    return { ok: false, reason: "failed" };
  }
}
