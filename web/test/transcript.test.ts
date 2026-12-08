import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildTranscript } from "@/lib/transcript";
import type { UiMessage } from "@/stores/chat-store";

const msg = (m: Partial<UiMessage> & Pick<UiMessage, "id" | "from" | "text">): UiMessage => ({
  ts: Date.UTC(2026, 0, 1, 12, 0),
  receivedAt: 0,
  status: "sent",
  reactions: {},
  ...m,
});

describe("saved chat file", () => {
  it("includes names, edits, replies and unsends, and skips failed messages", () => {
    const text = buildTranscript(
      [
        msg({ id: "1", from: "stranger", text: "hey!" }),
        msg({ id: "2", from: "me", text: "hi\nhow are you", edited: true }),
        msg({ id: "3", from: "stranger", text: "good", replyTo: "2" }),
        msg({ id: "4", from: "me", text: "", unsent: true }),
        msg({ id: "5", from: "me", text: "never sent", status: "failed" }),
      ],
      "Witty Fox",
      "Curious Panda",
    );
    assert.match(text, /^usap chat with Witty Fox\n/);
    assert.match(text, /Witty Fox: hey!/);
    assert.match(text, /You \(Curious Panda\): hi\n {4}how are you \(edited\)/);
    assert.match(text, /Witty Fox, replying to "hi\nhow are you":\n {4}good/);
    assert.match(text, /You \(Curious Panda\) unsent a message/);
    assert.doesNotMatch(text, /never sent/);
  });
});
