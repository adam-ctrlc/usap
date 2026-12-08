import { chatConfig } from "../config.js";
import { state, type User } from "./state.js";

/**
 * Matchmaking. Each queued user has a "need" that relaxes while they wait:
 *   INTEREST  shares an interest (spelling variants count: "gaming" = "games")
 *   TOPIC     into a related topic ("valorant" and "minecraft" are both gaming)   after topicAfterMs
 *   ANY       anyone at all                                                       after anyoneAfterMs
 * People without interests are ANY from the start, and so is anyone with nobody even
 * loosely like-minded in the queue once aloneGraceMs has passed (waiting would be pointless).
 *
 * Two people can be matched when how well they fit meets BOTH of their needs. Among those,
 * the best score wins: closer fit, rarer shared interests, same language, same area, and
 * people who've waited longer. Recent partners are tried last. Oldest waiters pick first.
 */

export interface Match {
  a: User;
  b: User;
  commonInterests: string[];
  /** Set when they share a related topic rather than an exact interest, e.g. "gaming". */
  sharedTopic?: string;
}

const ANY = 0;
const TOPIC = 1;
const INTEREST = 2;
type Level = typeof ANY | typeof TOPIC | typeof INTEREST;

const LEVEL_POINTS = 100;
const LANGUAGE_BONUS = 3;
const REGION_BONUS = 1;
/** Up to +2 for the partner who has waited longest (0.1 per second, capped). */
const WAIT_BONUS_PER_SEC = 0.1;
const WAIT_BONUS_MAX = 2;
/** Bigger than one fit level: a new face with a related topic beats a recent partner with an exact one. */
const RECENT_PARTNER_PENALTY = 120;
/** Trusted people meet other trusted people first; low-trust people meet each other first. */
const TRUST_MISMATCH_PENALTY = 150;
/** Max candidates looked at per index / per "anyone" scan (the longest-waiting ones), so huge queues stay cheap. */
const SCAN_CAP = 128;
/** The most a pairing can score beyond its fit level and shared-interest rarity. */
const MAX_EXTRAS = LANGUAGE_BONUS + REGION_BONUS + WAIT_BONUS_MAX;

const intersect = (a: string[], b: string[]) => a.filter((x) => b.includes(x));

function fit(a: User, b: User): { level: Level; common: string[]; topic?: string } {
  const common = intersect(a.interests, b.interests);
  if (common.length > 0) return { level: INTEREST, common };
  const topic = a.topics.find((t) => b.topics.includes(t));
  if (topic) return { level: TOPIC, common: [], topic };
  return { level: ANY, common: [] };
}

/** Rare shared interests say more than popular ones: "kpop" > "music". */
function rarity(common: string[]) {
  let sum = 0;
  for (const c of common) sum += 1 + Math.log(1 + state.queue.size / (state.byInterest.get(c)?.size ?? 1));
  return sum;
}

class Round {
  readonly taken = new Set<string>();
  private readonly likeMinded = new Map<string, boolean>();
  private readonly lowTrust = new Map<string, boolean>();

  private isLowTrust(u: User) {
    let low = this.lowTrust.get(u.clientId);
    if (low === undefined) {
      low = state.isLowTrust(u.clientId, chatConfig.lowTrustReporters, chatConfig.lowTrustDownvotes);
      this.lowTrust.set(u.clientId, low);
    }
    return low;
  }
  /** Queued users who'd accept anyone right now (computed once per round). */
  readonly relaxed: string[] = [];

  constructor(readonly now: number) {
    for (const id of state.queue) {
      const u = state.users.get(id);
      if (u && this.need(u) === ANY) this.relaxed.push(id);
    }
  }

  /** Is anyone else waiting who shares an interest or topic with `u`? */
  private hasLikeMinded(u: User) {
    let found = this.likeMinded.get(u.id);
    if (found !== undefined) return found;
    const others = (index: Map<string, Set<string>>, keys: string[]) =>
      keys.some((k) => {
        const set = index.get(k);
        return set !== undefined && (set.size > 1 || !set.has(u.id));
      });
    found = others(state.byInterest, u.interests) || others(state.byTopic, u.topics);
    this.likeMinded.set(u.id, found);
    return found;
  }

  need(u: User): Level {
    if (u.interests.length === 0) return ANY;
    const waited = this.now - u.queuedAt;
    if (waited >= chatConfig.anyoneAfterMs) return ANY;
    if (waited >= chatConfig.aloneGraceMs && !this.hasLikeMinded(u)) return ANY;
    if (waited >= chatConfig.topicAfterMs) return TOPIC;
    return INTEREST;
  }

  /** null = these two can't be matched (yet). */
  score(a: User, b: User) {
    if (a.clientId === b.clientId || state.isBlocked(a.clientId, b.clientId)) return null;
    const justTalked = (x: User, y: User) =>
      x.lastPartnerId === y.id && this.now - (x.lastPartnerAt ?? 0) < chatConfig.rematchCooldownMs;
    if (justTalked(a, b) || justTalked(b, a)) return null;

    const f = fit(a, b);
    if (f.level < Math.max(this.need(a), this.need(b))) return null;
    // Reported / badly rated people meet each other first. A trusted person is only paired
    // with one after waiting a while with nobody else around (never a hard block).
    const lowA = this.isLowTrust(a);
    if (lowA !== this.isLowTrust(b)) {
      const trusted = lowA ? b : a;
      if (this.now - trusted.queuedAt < chatConfig.lowTrustAfterMs) return null;
    }

    let score = f.level * LEVEL_POINTS + rarity(f.common);
    if (a.language && a.language === b.language) score += LANGUAGE_BONUS;
    if (a.region && a.region === b.region) score += REGION_BONUS;
    score += Math.min(((this.now - b.queuedAt) / 1000) * WAIT_BONUS_PER_SEC, WAIT_BONUS_MAX);
    if (state.pairedRecently(a.clientId, b.clientId, this.now, chatConfig.recentPartnerWindowMs)) {
      score -= RECENT_PARTNER_PENALTY;
    }
    if (this.isLowTrust(a) !== this.isLowTrust(b)) score -= TRUST_MISMATCH_PENALTY;
    return { score, common: f.common, topic: f.topic };
  }

  bestFor(a: User) {
    let best: { user: User; score: number; common: string[]; topic?: string } | null = null;
    const seen = new Set<string>([a.id]);
    /** Scans candidates; `ceiling` = best score anyone from this source could reach (stop once reached). */
    const consider = (ids: Iterable<string>, ceiling: number) => {
      if (best && best.score >= ceiling) return;
      let n = 0;
      for (const id of ids) {
        if (seen.has(id) || this.taken.has(id)) continue;
        seen.add(id);
        const b = state.users.get(id);
        const s = b && this.score(a, b);
        if (s && (!best || s.score > best.score)) {
          best = { user: b, ...s };
          if (s.score >= ceiling) return;
        }
        if (++n >= SCAN_CAP) return;
      }
    };

    // Most specific first; each step only when `a` would accept that kind of match,
    // and only if it could still beat what's been found.
    for (const interest of a.interests) consider(state.byInterest.get(interest) ?? [], Infinity);
    const need = this.need(a);
    if (need <= TOPIC) for (const topic of a.topics) consider(state.byTopic.get(topic) ?? [], TOPIC * LEVEL_POINTS + MAX_EXTRAS);
    if (need === ANY) consider(this.relaxed, LANGUAGE_BONUS + REGION_BONUS);
    return best as { user: User; score: number; common: string[]; topic?: string } | null;
  }
}

/** Pair up as many queued users as possible. Oldest users get first pick. */
export function findMatches(now = Date.now()): Match[] {
  if (state.queue.size < 2) return [];
  const round = new Round(now);
  const matches: Match[] = [];
  for (const aId of state.queue) {
    if (round.taken.has(aId)) continue;
    const a = state.users.get(aId);
    if (!a) continue;
    const best = round.bestFor(a);
    if (!best) continue;
    round.taken.add(a.id).add(best.user.id);
    state.rememberPair(a.clientId, best.user.clientId, now);
    matches.push({ a, b: best.user, commonInterests: best.common, sharedTopic: best.topic });
  }
  for (const id of round.taken) state.dequeue(id);
  return matches;
}
