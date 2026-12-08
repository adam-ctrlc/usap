import type { UiMessage } from "@/stores/chat-store";

const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const full = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** The conversation as plain text, for saving on your own device. Nothing is uploaded. */
export function buildTranscript(messages: UiMessage[], strangerName: string, myName?: string): string {
  const byId = new Map(messages.map((m) => [m.id, m]));
  const who = (m: UiMessage) => (m.from === "me" ? (myName ? `You (${myName})` : "You") : strangerName);
  const lines = [`usap chat with ${strangerName}`, `Saved ${full.format(Date.now())}`, ""];
  for (const m of messages) {
    if (m.status === "failed") continue;
    const stamp = `[${time.format(m.ts)}]`;
    if (m.unsent) {
      lines.push(`${stamp} ${who(m)} unsent a message`);
      continue;
    }
    const replied = m.replyTo ? byId.get(m.replyTo) : undefined;
    if (replied && !replied.unsent) lines.push(`${stamp} ${who(m)}, replying to "${replied.text.slice(0, 60)}${replied.text.length > 60 ? "..." : ""}":`);
    const [first, ...rest] = m.text.split("\n");
    const head = replied && !replied.unsent ? `    ${first}` : `${stamp} ${who(m)}: ${first}`;
    const body = [head, ...rest.map((l) => `    ${l}`)];
    if (m.edited) body[body.length - 1] += " (edited)";
    lines.push(...body);
  }
  return lines.join("\n") + "\n";
}

export function downloadTranscript(text: string) {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const name = `usap-chat-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.txt`;
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
