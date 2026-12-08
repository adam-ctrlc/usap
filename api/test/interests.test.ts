import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canonicalInterest, topicsOf, typoDistance } from "../src/chat/interests.js";

describe("interests", () => {
  it("treats synonyms as the same interest", () => {
    assert.equal(canonicalInterest("gaming"), canonicalInterest("video games"));
  });

  it("fixes small typos in known interests", () => {
    assert.equal(canonicalInterest("minecarft"), "minecraft");
    assert.equal(canonicalInterest("anmie"), "anime");
    assert.equal(canonicalInterest("Video Gmaes"), canonicalInterest("video games"));
  });

  it("leaves short words alone", () => {
    for (const word of ["art", "rap", "dgs"]) assert.equal(canonicalInterest(word), word);
  });

  it("matches typos of interests someone typed recently", () => {
    assert.equal(canonicalInterest("skateboarding"), "skateboarding");
    assert.equal(canonicalInterest("skatebording"), "skateboarding");
  });

  it("knows which topic an interest belongs to", () => {
    assert.ok(topicsOf(canonicalInterest("valorant")).includes("gaming"));
  });

  it("measures typo distance with swaps counting once", () => {
    assert.equal(typoDistance("abcd", "abdc", 2), 1);
    assert.equal(typoDistance("kitten", "sitting", 5), 3);
    assert.ok(typoDistance("music", "chess", 2) > 2);
  });
});
