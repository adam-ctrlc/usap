/**
 * Finds things that look like links (https://..., www..., or bare domains like bit.ly/abc).
 * Chat never renders them as clickable; we only use this to highlight them and warn.
 */
const LINK_RE =
  /((?:https?:\/\/|www\.)[^\s<>"']+|(?<![@\w.-])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|io|co|me|gg|xyz|ly|app|dev|link|info|ru|tk|ph|tv|to|be|cc|us|uk|top|click|site|online|shop|live)\b(?:\/[^\s<>"']*)?)/gi;

export type TextPart = { text: string; link: boolean };

export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK_RE)) {
    const i = m.index ?? 0;
    if (i > last) parts.push({ text: text.slice(last, i), link: false });
    parts.push({ text: m[0], link: true });
    last = i + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), link: false });
  return parts;
}

export const hasLink = (text: string) => splitLinks(text).some((p) => p.link);
