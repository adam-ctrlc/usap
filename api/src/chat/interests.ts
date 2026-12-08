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

/** One name per interest: synonyms collapse, simple plurals ("cats" -> "cat") too. */
export function canonicalInterest(raw: string): string {
  const s = raw.trim().toLowerCase().replace(/^#/, "").replace(/\s+/g, " ");
  if (SYNONYMS[s]) return SYNONYMS[s];
  if (TOPICS_OF.has(s)) return s;
  // "dogs" -> "dog" only when the singular is a known interest, so "news" or "chess" stay as typed.
  if (s.endsWith("s") && !s.endsWith("ss")) {
    const singular = SYNONYMS[s.slice(0, -1)] ?? s.slice(0, -1);
    if (TOPICS_OF.has(singular)) return singular;
  }
  return s;
}

/** Topics an (already canonical) interest belongs to. Unknown interests have none. */
export const topicsOf = (interest: string) => TOPICS_OF.get(interest) ?? [];
