/** Conversation starters, offered at the start of a chat. */
export const ICEBREAKERS = [
  "What's the best thing that happened to you this week?",
  "If you could live anywhere for a year, where would you go?",
  "What's a song you've had on repeat lately?",
  "What's your go-to comfort food?",
  "Are you more of a morning person or a night owl?",
  "What's a hobby you'd love to get into?",
  "What show or movie could you rewatch forever?",
  "If you could have dinner with anyone, who would it be?",
  "What's the most random skill you have?",
  "Beach, mountains or city?",
  "What's something small that always makes your day better?",
  "What was the last thing that made you laugh out loud?",
  "If you could instantly learn any language, which one?",
  "Cats, dogs, or neither?",
  "What's a game you never get tired of?",
  "What's on your bucket list?",
  "What's the best advice anyone has given you?",
  "Coffee, tea, or something else?",
  "What would your perfect weekend look like?",
  "What's a place you visited that surprised you?",
  "What's your unpopular opinion about food?",
  "If your life had a theme song, what would it be?",
  "What's something you're looking forward to?",
  "What fictional world would you want to live in?",
];

export function randomIcebreaker(except?: string) {
  const pool = ICEBREAKERS.filter((q) => q !== except);
  return pool[Math.floor(Math.random() * pool.length)]!;
}
