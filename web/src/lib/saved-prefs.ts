/**
 * Read/write the saved interests without loading the chat store (and socket.io) on the home page.
 * Same localStorage entry the chat store persists to; the store reloads it when the chat opens.
 */

const KEY = "usap-prefs";
const CHANGE = "usap-prefs-change";

export const MAX_INTERESTS = 8;
export const STARTER_INTERESTS = ["music", "games", "movies", "anime", "books", "sports", "travel", "art", "food", "tech"];
export const normalizeInterest = (s: string) => s.trim().toLowerCase().replace(/^#/, "").slice(0, 24);

type Saved = { state?: { interests?: unknown } & Record<string, unknown>; version?: number };

const read = (raw: string | null): Saved | null => {
  try {
    const j = JSON.parse(raw ?? "null");
    return j && typeof j === "object" ? (j as Saved) : null;
  } catch {
    return null;
  }
};

export const savedPrefs = {
  subscribe(listener: () => void) {
    window.addEventListener("storage", listener);
    window.addEventListener(CHANGE, listener);
    return () => {
      window.removeEventListener("storage", listener);
      window.removeEventListener(CHANGE, listener);
    };
  },
  /** Raw string snapshot (stable between changes, as useSyncExternalStore needs). */
  snapshot: () => localStorage.getItem(KEY),
  interestsFrom(raw: string | null): string[] {
    const interests = read(raw)?.state?.interests;
    return Array.isArray(interests) ? interests.filter((i): i is string => typeof i === "string") : [];
  },
  setInterests(interests: string[]) {
    const saved = read(localStorage.getItem(KEY)) ?? { state: {}, version: 0 };
    saved.state = { ...saved.state, interests };
    localStorage.setItem(KEY, JSON.stringify(saved));
    window.dispatchEvent(new Event(CHANGE));
  },
};
