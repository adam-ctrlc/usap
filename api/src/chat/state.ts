import type { Report, ReportReason, Stats } from "../types.js";

export type UserStatus = "idle" | "searching" | "chatting";

export interface User {
  id: string;
  /** Anonymous per-browser id (from localStorage), used for blocks. Falls back to the socket id. */
  clientId: string;
  nickname: string;
  animal: string;
  interests: string[];
  /** Matching preferences (soft): same language / same area are preferred, never required. */
  language?: string;
  region?: string;
  status: UserStatus;
  queuedAt: number;
  roomId?: string;
  partnerId?: string;
  lastPartnerId?: string;
  lastPartnerAt?: number;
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
  /** What each queued user was indexed under (their interests can change before they're dequeued). */
  private readonly indexed = new Map<string, string[]>();

  /** clientId -> clientIds they must never be matched with again (in memory). */
  readonly blocks = new Map<string, Set<string>>();
  /** Recent reports, newest last (in memory, capped). Swap for a database to review them later. */
  readonly reports: Report[] = [];

  add(id: string, nickname: string, clientId = id): User {
    const user: User = { id, clientId, nickname, animal: "cat", interests: [], status: "idle", queuedAt: 0, recentMessages: [] };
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
    for (const interest of user.interests) {
      const set = this.byInterest.get(interest) ?? new Set<string>();
      set.add(user.id);
      this.byInterest.set(interest, set);
    }
    this.indexed.set(user.id, user.interests);
  }

  dequeue(id: string) {
    if (!this.queue.delete(id)) return;
    for (const interest of this.indexed.get(id) ?? []) {
      const set = this.byInterest.get(interest);
      set?.delete(id);
      if (set?.size === 0) this.byInterest.delete(interest);
    }
    this.indexed.delete(id);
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

export const state = new ChatState();
