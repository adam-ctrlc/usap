import { CHAT } from "./chat";
import { COMMON } from "./common";
import { PAGES } from "./pages";

/** English text -> Filipino. Split by area so the files stay readable. */
export const FIL: Record<string, string> = { ...COMMON, ...PAGES, ...CHAT };
