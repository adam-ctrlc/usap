import { chatConfig } from "../config.js";
import { state, type User } from "./state.js";

export interface Match {
  a: User;
  b: User;
  commonInterests: string[];
}
/** Interests are capped at a handful, so includes() beats allocating a Set per pair. */
const intersect = (a: string[], b: string[]) => a.filter((x) => b.includes(x));

/** Small tie-breakers: same language beats same area. Never enough to outrank a shared interest. */
const LANGUAGE_BONUS = 3;
const REGION_BONUS = 1;
const MAX_BONUS = LANGUAGE_BONUS + REGION_BONUS;
/** Upper bound on "anyone" candidates checked per user, so a huge queue stays cheap. */
const MAX_OPEN_SCAN = 256;

function closeness(a: User, b: User) {
  return (
    (a.language && a.language === b.language ? LANGUAGE_BONUS : 0) +
    (a.region && a.region === b.region ? REGION_BONUS : 0)
  );
}

/**
 * Score how good a pairing is. Returns null if the two shouldn't be matched yet.
 * Shared interests win; once someone has waited long enough, anyone will do.
 */
function score(a: User, b: User, now: number): { score: number; common: string[] } | null {
  const recentlyPaired = (x: User, y: User) =>
    x.lastPartnerId === y.id && now - (x.lastPartnerAt ?? 0) < chatConfig.rematchCooldownMs;
  if (recentlyPaired(a, b) || recentlyPaired(b, a)) return null;
  if (a.clientId === b.clientId || state.isBlocked(a.clientId, b.clientId)) return null;

  const bonus = closeness(a, b);
  const common = intersect(a.interests, b.interests);
  if (common.length > 0) return { score: 10 + common.length + bonus, common };

  const noPreference = a.interests.length === 0 && b.interests.length === 0;
  const waitedLongEnough =
    now - a.queuedAt > chatConfig.interestTimeoutMs || now - b.queuedAt > chatConfig.interestTimeoutMs;
  // Someone with no interests can match anyone who has waited out their interest timeout.
  const oneOpen =
    (a.interests.length === 0 && now - b.queuedAt > chatConfig.interestTimeoutMs) ||
    (b.interests.length === 0 && now - a.queuedAt > chatConfig.interestTimeoutMs);

  if (noPreference || oneOpen || waitedLongEnough) return { score: bonus, common: [] };
  return null;
}

/**
 * Best partner for `a`. Looks at people sharing an interest first (via the interest index),
 * then falls back to "anyone". A no-shared-interest match needs one side to be "open"
 * (no interests, or waited out the timeout), so unless `a` has waited, only open users are scanned.
 */
function bestFor(a: User, now: number, taken: Set<string>, open: string[]) {
  let best: { user: User; score: number; common: string[] } | null = null;
  for (const interest of a.interests) {
    for (const id of state.byInterest.get(interest) ?? []) {
      if (id === a.id || taken.has(id)) continue;
      const b = state.users.get(id);
      if (!b) continue;
      const s = score(a, b, now);
      if (s && (!best || s.score > best.score)) best = { user: b, ...s };
    }
  }
  if (best) return best;

  // Nobody shares an interest: prefer someone who speaks your language / is nearby, else anyone.
  const aWaited = now - a.queuedAt > chatConfig.interestTimeoutMs;
  let scanned = 0;
  for (const id of aWaited ? state.queue : open) {
    if (id === a.id || taken.has(id)) continue;
    const b = state.users.get(id);
    if (!b) continue;
    const s = score(a, b, now);
    if (s && (!best || s.score > best.score)) {
      best = { user: b, ...s };
      if (s.score >= MAX_BONUS) break;
    }
    if (++scanned >= MAX_OPEN_SCAN) break;
  }
  return best;
}

/** Pair up as many queued users as possible. Oldest users get first pick. */
export function findMatches(now = Date.now()): Match[] {
  if (state.queue.size < 2) return [];

  const open: string[] = [];
  for (const id of state.queue) {
    const u = state.users.get(id);
    if (u && (u.interests.length === 0 || now - u.queuedAt > chatConfig.interestTimeoutMs)) open.push(id);
  }

  const matches: Match[] = [];
  const taken = new Set<string>();
  for (const aId of state.queue) {
    if (taken.has(aId)) continue;
    const a = state.users.get(aId);
    if (!a) continue;
    const best = bestFor(a, now, taken, open);
    if (best) {
      taken.add(a.id).add(best.user.id);
      matches.push({ a, b: best.user, commonInterests: best.common });
    }
  }

  for (const id of taken) state.dequeue(id);
  return matches;
}
