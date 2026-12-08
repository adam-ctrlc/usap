import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { chatConfig } from "../src/config.js";
import { canonicalInterest, topicsOf } from "../src/chat/interests.js";
import { findMatches } from "../src/chat/matchmaker.js";
import { state, type User } from "../src/chat/state.js";

let n = 0;
const NOW = 1_000_000_000;

/** A user who joined the queue `waitedMs` ago. Unique ids/clients per call, so tests don't affect each other. */
function queued(opts: { interests?: string[]; waitedMs?: number; language?: string; client?: string } = {}): User {
  const id = `mm-${++n}`;
  const user = state.add(id, id, opts.client ?? `client-${id}`);
  user.interests = [...new Set((opts.interests ?? []).map(canonicalInterest))];
  user.topics = [...new Set(user.interests.flatMap(topicsOf))];
  user.language = opts.language;
  state.enqueue(user);
  user.queuedAt = NOW - (opts.waitedMs ?? 0);
  return user;
}

const partnerOf = (matches: ReturnType<typeof findMatches>, user: User) => {
  const m = matches.find((x) => x.a === user || x.b === user);
  return m ? (m.a === user ? m.b : m.a) : undefined;
};

describe("matchmaker", () => {
  beforeEach(() => {
    for (const id of [...state.queue]) state.remove(id);
  });

  it("matches the same interest written differently right away", () => {
    const a = queued({ interests: ["gaming"] });
    const b = queued({ interests: ["video games"] });
    const [match] = findMatches(NOW);
    assert.ok(match);
    assert.equal(partnerOf([match], a), b);
    assert.equal(match.commonInterests.length, 1);
  });

  it("matches a typo with the right spelling right away", () => {
    const a = queued({ interests: ["minecarft"] });
    const b = queued({ interests: ["minecraft"] });
    assert.equal(partnerOf(findMatches(NOW), a), b);
  });

  it("waits a moment, then matches a related topic", () => {
    const a = queued({ interests: ["valorant"] });
    queued({ interests: ["minecraft"] });
    assert.equal(findMatches(NOW).length, 0, "no exact match at first");
    const later = findMatches(NOW + chatConfig.topicAfterMs + 100);
    assert.equal(later.length, 1);
    assert.equal(later[0]!.sharedTopic, "gaming");
    assert.ok(partnerOf(later, a));
  });

  it("matches anyone soon when nobody like-minded is around", () => {
    queued({ interests: ["cooking"] });
    queued();
    assert.equal(findMatches(NOW).length, 0);
    assert.equal(findMatches(NOW + chatConfig.aloneGraceMs + 100).length, 1);
  });

  it("prefers the rarer shared interest", () => {
    const x = queued({ interests: ["music", "chess"] });
    queued({ interests: ["music"] });
    queued({ interests: ["music"] });
    queued({ interests: ["music"] });
    const chess = queued({ interests: ["chess"] });
    assert.equal(partnerOf(findMatches(NOW), x), chess);
  });

  it("prefers someone who speaks the same language", () => {
    const x = queued({ language: "en", waitedMs: 6_000 });
    queued({ language: "es", waitedMs: 6_000 });
    const sameLanguage = queued({ language: "en", waitedMs: 6_000 });
    assert.equal(partnerOf(findMatches(NOW), x), sameLanguage);
  });

  it("never matches two tabs of the same browser", () => {
    queued({ client: "same-browser", waitedMs: 60_000 });
    queued({ client: "same-browser", waitedMs: 60_000 });
    assert.equal(findMatches(NOW).length, 0);
  });

  it("never matches a blocked pair", () => {
    const a = queued({ waitedMs: 60_000 });
    const b = queued({ waitedMs: 60_000 });
    state.block(a.clientId, b.clientId);
    assert.equal(findMatches(NOW).length, 0);
  });

  it("matches reported people with each other first", () => {
    const low = queued({ client: "often-reported" });
    state.addReport({ reason: "spam", reporter: "r1", reported: low.clientId });
    state.addReport({ reason: "spam", reporter: "r2", reported: low.clientId });
    const t1 = queued();
    const t2 = queued();
    const matches = findMatches(NOW);
    assert.equal(partnerOf(matches, t1), t2);
    assert.equal(partnerOf(matches, low), undefined);
  });

  it("still matches a reported person after a trusted one has waited a while", () => {
    const low = queued({ client: "reported-again", waitedMs: 10_000 });
    state.addReport({ reason: "spam", reporter: "r3", reported: low.clientId });
    state.addReport({ reason: "spam", reporter: "r4", reported: low.clientId });
    const trusted = queued();
    assert.equal(findMatches(NOW).length, 0);
    assert.equal(partnerOf(findMatches(NOW + chatConfig.lowTrustAfterMs + 100), trusted), low);
  });
});
