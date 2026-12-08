import type { Report, ReportReason, Stats } from "../types.js";

export type UserStatus = "idle" | "searching" | "chatting";

export interface User {
  id: string;
  /** Anonymous per-browser id (from localStorage), used for blocks. Falls back to the socket id. */
  clientId: string;
  nickname: string;
  animal: string;
  interests: string[];
  /** Topics of the interests ("valorant" -> "gaming"), for "related interest" matches. */
  topics: string[];
  /** Matching preferences (soft): same language / same area are preferred, never required. */
  language?: string;
  region?: string;
  status: UserStatus;
  queuedAt: number;
  roomId?: string;
  partnerId?: string;
  lastPartnerId?: string;
  lastPartnerAt?: number;
  /** Who they last chatted with (anonymous client id), for rating that chat. */
  lastPartnerClientId?: string;
  /** Client id of the chat they already rated, so each chat is rated once. */
  ratedPartnerClientId?: string;
  /** Recent messages (normalized text + time), for spam checks. */
  recentTexts: { text: string; at: number; link: boolean }[];
  /** Last time this user invited their partner to a game. */
  lastGameInviteAt?: number;
  /** Last time this user nudged their partner. */
  lastNudgeAt?: number;
  /** Timestamps of recent messages, for rate limiting. */
  recentMessages: number[];
}

/** In-memory registry of connected users. Swap for Redis to scale horizontally. */
class ChatState {
  readonly users = new Map<string, User>();
  /** Socket ids waiting for a partner, oldest first (Sets keep insertion order; O(1) removal). */
  readonly queue = new Set<string>();
  /** interest -> queued socket ids with that interest, so matching doesn't scan the whole queue. */
  readonly byInterest = new Map<string, Set<string>>();
  /** topic -> queued socket ids with an interest in that topic. */
  readonly byTopic = new Map<string, Set<string>>();
  /** What each queued user was indexed under (their interests can change before they're dequeued). */
  private readonly indexed = new Map<string, { interests: string[]; topics: string[] }>();
  /** clientId -> (clientId -> when they were last matched), for "don't keep meeting the same people". */
  private readonly recentPairs = new Map<string, Map<string, number>>();

  /** clientId -> clientIds they must never be matched with again (in memory). */
  readonly blocks = new Map<string, Set<string>>();
  /** Recent reports, newest last (in memory, capped). Swap for a database to review them later. */
  readonly reports: Report[] = [];
  /** clientId -> distinct clientIds who reported them. */
  private readonly reportedBy = new Map<string, Set<string>>();
  /** clientId -> (rater clientId -> thumbs up?). One vote per rater. */
  private readonly ratings = new Map<string, Map<string, boolean>>();

  add(id: string, nickname: string, clientId = id): User {
    const user: User = { id, clientId, nickname, animal: "cat", interests: [], topics: [], status: "idle", queuedAt: 0, recentMessages: [], recentTexts: [] };
    this.users.set(id, user);
    return user;
  }

  remove(id: string) {
    this.dequeue(id);
    this.users.delete(id);
  }

  enqueue(user: User) {
    this.dequeue(user.id);
    user.status = "searching";
    user.queuedAt = Date.now();
    this.queue.add(user.id);
    addTo(this.byInterest, user.interests, user.id);
    addTo(this.byTopic, user.topics, user.id);
    this.indexed.set(user.id, { interests: user.interests, topics: user.topics });
  }

  dequeue(id: string) {
    if (!this.queue.delete(id)) return;
    const was = this.indexed.get(id);
    if (was) {
      removeFrom(this.byInterest, was.interests, id);
      removeFrom(this.byTopic, was.topics, id);
    }
    this.indexed.delete(id);
  }

  rememberPair(a: string, b: string, now = Date.now()) {
    for (const [x, y] of [
      [a, b],
      [b, a],
    ] as const) {
      const recent = this.recentPairs.get(x) ?? new Map<string, number>();
      recent.delete(y);
      recent.set(y, now);
      if (recent.size > 20) recent.delete(recent.keys().next().value!);
      this.recentPairs.set(x, recent);
    }
    if (++this.pairsSinceSweep >= 1000) this.sweepRecentPairs(now);
  }

  pairedRecently(a: string, b: string, now: number, windowMs: number) {
    const at = this.recentPairs.get(a)?.get(b);
    return at !== undefined && now - at < windowMs;
  }

  private pairsSinceSweep = 0;
  /** Forget pairs older than an hour so the map doesn't grow forever. */
  private sweepRecentPairs(now: number) {
    this.pairsSinceSweep = 0;
    for (const [client, recent] of this.recentPairs) {
      for (const [other, at] of recent) if (now - at > 3_600_000) recent.delete(other);
      if (recent.size === 0) this.recentPairs.delete(client);
    }
  }

  block(a: string, b: string) {
    for (const [x, y] of [
      [a, b],
      [b, a],
    ] as const) {
      const set = this.blocks.get(x) ?? new Set<string>();
      set.add(y);
      this.blocks.set(x, set);
    }
  }

  isBlocked(a: string, b: string) {
    return this.blocks.get(a)?.has(b) ?? false;
  }

  addReport(report: { reason: ReportReason; reporter: string; reported: string }) {
    this.reports.push({ at: Date.now(), ...report });
    if (this.reports.length > 500) this.reports.shift();
    const by = this.reportedBy.get(report.reported) ?? new Set<string>();
    by.add(report.reporter);
    this.reportedBy.set(report.reported, by);
  }

  rate(rated: string, rater: string, good: boolean) {
    const votes = this.ratings.get(rated) ?? new Map<string, boolean>();
    votes.set(rater, good);
    this.ratings.set(rated, votes);
  }

  /**
   * Reported by several different people, or mostly thumbs-down: they're matched with others like them
   * first (never blocked outright; reports and votes reset when the server restarts).
   */
  isLowTrust(clientId: string, minReporters: number, minDownvotes: number) {
    if ((this.reportedBy.get(clientId)?.size ?? 0) >= minReporters) return true;
    const votes = this.ratings.get(clientId);
    if (!votes) return false;
    let up = 0;
    let down = 0;
    for (const good of votes.values()) good ? up++ : down++;
    return down >= minDownvotes && down > up * 2;
  }
  stats(): Stats {
    let searching = 0;
    let chatting = 0;
    for (const u of this.users.values()) {
      if (u.status === "searching") searching++;
      else if (u.status === "chatting") chatting++;
    }
    return { online: this.users.size, searching, chatting };
  }

  private trendingCache: { at: number; limit: number; value: { interest: string; count: number }[] } | null = null;

  /** Cached for a few seconds: it walks every user and sorts, and nobody needs it to the millisecond. */
  trendingInterests(limit = 12): { interest: string; count: number }[] {
    const now = Date.now();
    if (this.trendingCache && this.trendingCache.limit === limit && now - this.trendingCache.at < 5_000) {
      return this.trendingCache.value;
    }
    const value = this.computeTrending(limit);
    this.trendingCache = { at: now, limit, value };
    return value;
  }

  private computeTrending(limit: number): { interest: string; count: number }[] {
    const counts = new Map<string, number>();
    for (const u of this.users.values()) {
      for (const i of u.interests) counts.set(i, (counts.get(i) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([interest, count]) => ({ interest, count }));
  }
}

function addTo(index: Map<string, Set<string>>, keys: string[], id: string) {
  for (const key of keys) {
    const set = index.get(key) ?? new Set<string>();
    set.add(id);
    index.set(key, set);
  }
}

function removeFrom(index: Map<string, Set<string>>, keys: string[], id: string) {
  for (const key of keys) {
    const set = index.get(key);
    set?.delete(id);
    if (set?.size === 0) index.delete(key);
  }
}

export const state = new ChatState();
