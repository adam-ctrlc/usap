import { useCallback, useSyncExternalStore } from "react";
import { FIL } from "./fil";

/**
 * Tiny i18n: English text is the key. `t("Find someone new")` returns the Filipino version when the app is
 * in Filipino, or the English text when there's no translation yet. `{name}`-style params are filled in.
 * The choice is kept on this device (localStorage), so it applies after the first paint.
 */
export type Locale = "en" | "fil";
export type Params = Record<string, string | number>;

const KEY = "usap-lang";
let current: Locale = "en";
let loaded = false;
const listeners = new Set<() => void>();

function read(): Locale {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    try {
      current = localStorage.getItem(KEY) === "fil" ? "fil" : "en";
    } catch {}
  }
  return current;
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const getLocale = read;

export function setLocale(locale: Locale) {
  current = locale;
  loaded = true;
  try {
    localStorage.setItem(KEY, locale);
  } catch {}
  document.documentElement.lang = locale;
  listeners.forEach((fn) => fn());
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, read, () => "en");
}

/** Translate outside React (toasts, notifications, store actions). */
export function translate(text: string, params?: Params, locale: Locale = read()): string {
  let out = locale === "fil" ? (FIL[text] ?? text) : text;
  if (process.env.NODE_ENV !== "production" && locale === "fil" && !(text in FIL)) console.debug("[i18n] missing:", text);
  if (params) out = out.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
  return out;
}

/** `const t = useT();` then `t("Hello {name}", { name })`. Re-renders when the language changes. */
export function useT() {
  const locale = useLocale();
  return useCallback((text: string, params?: Params) => translate(text, params, locale), [locale]);
}
