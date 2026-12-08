import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { makeDistinct } from "../src/chat/identity.js";
import { spamCheck } from "../src/chat/spam.js";
import { state } from "../src/chat/state.js";
import { hasBlockedWord, maskBlockedWords } from "../src/chat/word-filter.js";

describe("word filter", () => {
  it("masks offensive words and keeps the length", () => {
    assert.equal(maskBlockedWords("hello fuck"), "hello ****");
    assert.ok(hasBlockedWord("FUCK"));
    assert.ok(hasBlockedWord("fuuuuck"));
  });

  it("leaves normal words alone", () => {
    for (const text of ["hello", "class", "assistant", "passion", "grape"]) {
      assert.equal(hasBlockedWord(text), false, text);
      assert.equal(maskBlockedWords(text), text);
    }
  });
});

describe("spam check", () => {
  it("refuses the same message a third time in a row", () => {
    const user = state.add("spam-1", "spam-1");
    assert.equal(spamCheck(user, "hi", 1000), null);
    assert.equal(spamCheck(user, "HI ", 1100), null);
    assert.ok(spamCheck(user, "hi", 1200));
    assert.equal(spamCheck(user, "something else", 1300), null);
  });

  it("allows a repeat after a while", () => {
    const user = state.add("spam-2", "spam-2");
    spamCheck(user, "hi", 1000);
    spamCheck(user, "hi", 1100);
    assert.equal(spamCheck(user, "hi", 1000 + 31_000), null);
  });

  it("limits links per minute", () => {
    const user = state.add("spam-3", "spam-3");
    const sends = ["a.com", "b.xyz", "c.ru", "d.io"].map((t, i) => spamCheck(user, `see ${t}`, 1000 + i));
    assert.deepEqual(sends.slice(0, 3), [null, null, null]);
    assert.ok(sends[3]);
    assert.equal(spamCheck(user, "no link here", 1010), null);
  });
});

describe("identities", () => {
  it("never leaves two people with the same animal or name", () => {
    for (let i = 0; i < 2000; i++) {
      const a = { nickname: "Brave Fish", animal: "fish" };
      const b = { nickname: "Brave Fish", animal: "fish" };
      makeDistinct(a, b);
      assert.notEqual(a.animal, b.animal);
      assert.notEqual(a.nickname, b.nickname);
    }
  });

  it("keeps a name someone chose and only changes the animal", () => {
    const b = { nickname: "Sam", animal: "dog" };
    makeDistinct({ nickname: "Alex", animal: "dog" }, b);
    assert.equal(b.nickname, "Sam");
    assert.notEqual(b.animal, "dog");
  });
});
