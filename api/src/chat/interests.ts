/**
 * Interest vocabulary: spelling variants collapse to one name ("gaming" -> "games"),
 * and related interests share a topic ("valorant" and "minecraft" are both "gaming").
 */

const SYNONYMS: Record<string, string> = {
  game: "games", gaming: "games", gamer: "games", videogames: "games", "video games": "games", "video game": "games",
  movie: "movies", film: "movies", films: "movies", cinema: "movies",
  book: "books", reading: "books", novels: "books",
  song: "music", songs: "music",
  "k-pop": "kpop", "k pop": "kpop",
  "k-drama": "kdrama", "k drama": "kdrama", kdramas: "kdrama",
  programming: "coding", code: "coding", developer: "coding", "web dev": "coding", webdev: "coding",
  technology: "tech",
  sport: "sports",
  traveling: "travel", travelling: "travel",
  cook: "cooking", baking: "cooking",
  drawing: "art", painting: "art",
  photo: "photography", photos: "photography",
  workout: "gym", fitness: "gym", lifting: "gym",
  run: "running",
  soccer: "football",
  cats: "cat", dogs: "dog",
  "machine learning": "ai",
  "tv shows": "series", "tv": "series", shows: "series",
  meme: "memes",
};

const TOPICS: Record<string, string[]> = {
  gaming: ["games", "minecraft", "valorant", "fortnite", "roblox", "league", "lol", "dota", "genshin", "pokemon", "chess", "esports", "mobile legends", "ml bb", "cod", "nintendo", "playstation", "xbox", "steam"],
  "movies and shows": ["movies", "series", "netflix", "kdrama", "anime", "cartoons", "marvel", "horror", "comedy", "documentaries"],
  music: ["music", "kpop", "rap", "hiphop", "rock", "pop", "jazz", "edm", "guitar", "piano", "singing", "concerts", "opm", "taylor swift", "bts"],
  "anime and manga": ["anime", "manga", "cosplay", "webtoon", "one piece", "naruto"],
  sports: ["sports", "football", "basketball", "volleyball", "tennis", "badminton", "nba", "f1", "boxing", "mma", "gym", "running", "cycling", "swimming"],
  "art and making things": ["art", "photography", "design", "writing", "poetry", "crafts", "fashion", "makeup", "music production"],
  tech: ["tech", "coding", "ai", "computers", "crypto", "startups", "gadgets", "linux"],
  books: ["books", "manga", "webtoon", "poetry", "writing", "fantasy", "philosophy"],
  food: ["food", "cooking", "coffee", "tea", "restaurants"],
  "travel and outdoors": ["travel", "hiking", "camping", "nature", "beach", "mountains", "road trips"],
  animals: ["animals", "cat", "dog", "pets"],
  learning: ["languages", "science", "history", "philosophy", "psychology", "space", "math", "school", "college"],
  "life and chat": ["memes", "relationships", "advice", "mental health", "random", "just chatting"],
};

const TOPICS_OF = new Map<string, string[]>();
for (const [topic, interests] of Object.entries(TOPICS)) {
  for (const interest of interests) TOPICS_OF.set(interest, [...(TOPICS_OF.get(interest) ?? []), topic]);
}

/** Every spelling we know: interests in topics plus synonym spellings. */
const KNOWN = [...new Set([...TOPICS_OF.keys(), ...Object.keys(SYNONYMS)])];

/** Interests people typed recently that aren't in our list ("skateboarding"), newest last. */
const recentUnknown = new Map<string, true>();
const RECENT_UNKNOWN_MAX = 2000;

/** How many typos a word of this length may have and still count: none for short words ("art" vs "arc"). */
const typosAllowed = (length: number) => (length < 4 ? 0 : length < 7 ? 1 : 2);

/**
 * Typo distance: letters missing, extra, wrong, or two swapped ("anmie" -> "anime" = 1).
 * Gives up early (returns max + 1) once the words are clearly further apart than `max`.
 */
export function typoDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2]! + 1);
      cur.push(d);
      rowMin = Math.min(rowMin, d);
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length]!;
}

function closest(word: string, candidates: Iterable<string>, max: number) {
  let best: string | null = null;
  let bestDistance = max + 1;
  for (const c of candidates) {
    if (c === word) continue;
    const d = typoDistance(word, c, Math.min(max, bestDistance - 1));
    if (d < bestDistance) {
      best = c;
      bestDistance = d;
      if (d === 1) break;
    }
  }
  return best;
}

/**
 * One name per interest, so different spellings still match:
 *   synonyms ("gaming" -> "games"), plurals ("cats" -> "cat"),
 *   typos of known interests ("minecarft" -> "minecraft"),
 *   and typos of what others typed recently ("skatebording" -> "skateboarding").
 */
export function canonicalInterest(raw: string): string {
  const s = raw.trim().toLowerCase().replace(/^#/, "").replace(/\s+/g, " ");
  if (SYNONYMS[s]) return SYNONYMS[s];
  if (TOPICS_OF.has(s)) return s;
  // "dogs" -> "dog" only when the singular is a known interest, so "news" or "chess" stay as typed.
  if (s.endsWith("s") && !s.endsWith("ss")) {
    const singular = SYNONYMS[s.slice(0, -1)] ?? s.slice(0, -1);
    if (TOPICS_OF.has(singular)) return singular;
  }

  const max = typosAllowed(s.length);
  if (max > 0) {
    const known = closest(s, KNOWN, max);
    if (known) return SYNONYMS[known] ?? known;
    const typedByOthers = closest(s, recentUnknown.keys(), max);
    if (typedByOthers) return typedByOthers;
  }

  // Remember new interests so later typos of them still match.
  recentUnknown.delete(s);
  recentUnknown.set(s, true);
  if (recentUnknown.size > RECENT_UNKNOWN_MAX) recentUnknown.delete(recentUnknown.keys().next().value!);
  return s;
}

/** Topics an (already canonical) interest belongs to. Unknown interests have none. */
export const topicsOf = (interest: string) => TOPICS_OF.get(interest) ?? [];
