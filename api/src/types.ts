/**
 * Socket event contract. Mirrored in web/src/lib/socket-events.ts - keep both in sync.
 */

export type EndReason = "you-left" | "stranger-left" | "stranger-disconnected" | "reported";

export const REACTIONS = ["like", "love", "haha", "wow", "sad", "angry"] as const;
export type Reaction = (typeof REACTIONS)[number];

export const REPORT_REASONS = ["spam", "harassment", "inappropriate", "underage", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const GAMES = ["would-you-rather", "tic-tac-toe"] as const;
export type GameKind = (typeof GAMES)[number];

/** A mini game, as one player sees it. */
export interface GameView {
  id: string;
  kind: GameKind;
  /** invited: waiting for a yes; playing; over: this round is done (rematch / next question possible). */
  status: "invited" | "playing" | "over";
  /** You sent the invite. */
  invitedByMe: boolean;
  /** Rounds started so far. */
  round: number;
  // Would you rather
  question?: { a: string; b: string };
  myPick?: 0 | 1;
  /** Their pick: "hidden" until you've both picked. */
  theirPick?: 0 | 1 | "hidden";
  /** Rounds where you picked the same, out of finished rounds. */
  agreed?: number;
  rounds?: number;
  // Tic-tac-toe
  board?: ("me" | "them" | null)[];
  mySymbol?: "X" | "O";
  myTurn?: boolean;
  result?: "won" | "lost" | "draw";
  /** The winning row of cells. */
  line?: number[];
  score?: { me: number; them: number; draws: number };
}

export interface Stats {
  online: number;
  searching: number;
  chatting: number;
}

export interface Report {
  at: number;
  reason: ReportReason;
  /** Anonymous client ids (never names or messages: chats aren't stored). */
  reporter: string;
  reported: string;
}

export interface ChatMessage {
  id: string;
  text: string;
  /** Server timestamp in ms. */
  ts: number;
  /** Id of the message this one replies to. */
  replyTo?: string;
}

export interface MatchPayload {
  roomId: string;
  /** animal: one of the animal keys (api/src/chat/identity.ts, web/src/lib/animals.tsx) */
  stranger: { nickname: string; animal: string };
  /** How the stranger sees you. */
  you: { nickname: string; animal: string };
  commonInterests: string[];
  /** Language code you both prefer, if it's the same (e.g. "en"). */
  sharedLanguage?: string;
  /** No exact shared interest, but a related one, e.g. "gaming" for valorant + minecraft. */
  sharedTopic?: string;
}

export interface JoinPayload {
  nickname?: string;
  interests?: string[];
  /** Preferred language code, e.g. "en". Used as a matching preference, never a requirement. */
  language?: string;
  /** Rough area from the browser time zone, e.g. "Asia". Used as a matching preference. */
  region?: string;
}

export type AckResponse<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };
export type Ack<T = undefined> = (res: AckResponse<T>) => void;

export interface ServerToClientEvents {
  "queue:searching": () => void;
  "chat:matched": (payload: MatchPayload) => void;
  "chat:message": (message: ChatMessage) => void;
  "chat:typing": (typing: boolean) => void;
  /** The stranger reacted to a message (null = removed their reaction). */
  "chat:reaction": (payload: { messageId: string; reaction: Reaction | null }) => void;
  /** The stranger unsent one of their messages for everyone. */
  "chat:unsent": (payload: { messageId: string }) => void;
  /** The stranger edited one of their messages. */
  "chat:edited": (payload: { messageId: string; text: string }) => void;
  /** The stranger has seen your message (and everything before it). */
  "chat:seen": (payload: { messageId: string }) => void;
  /** The stranger switched away from (or back to) the chat tab. */
  "chat:presence": (payload: { away: boolean }) => void;
  /** The stranger is checking whether you're still there. */
  "chat:nudge": () => void;
  /** The game changed (null = closed). note: why it closed, for a friendly message. */
  "game:state": (payload: { game: GameView | null; note?: "declined" | "closed" }) => void;
  "chat:ended": (payload: { reason: EndReason }) => void;
}

export interface ClientToServerEvents {
  "queue:join": (payload: JoinPayload, ack?: Ack) => void;
  "queue:leave": () => void;
  "chat:message": (payload: { text: string; replyTo?: string }, ack?: Ack<ChatMessage>) => void;
  /** Unsend one of your own messages for everyone. */
  "chat:unsend": (payload: { messageId: string }, ack?: Ack) => void;
  /** Change the text of one of your own messages. The ack has the text as the stranger sees it. */
  "chat:edit": (payload: { messageId: string; text: string }, ack?: Ack<{ text: string }>) => void;
  "chat:typing": (typing: boolean) => void;
  "chat:react": (payload: { messageId: string; reaction: Reaction | null }) => void;
  /** Tell the stranger you've seen their message. */
  "chat:seen": (payload: { messageId: string }) => void;
  /** Your tab went to the background (away) or came back. */
  "chat:presence": (payload: { away: boolean }) => void;
  /** Ask the stranger if they're still there (rate limited). */
  "chat:nudge": (ack?: Ack) => void;
  /** After a chat ends: thumbs up (true) or down (false) for the person you just talked to. Once per chat. */
  "chat:rate": (payload: { good: boolean }, ack?: Ack) => void;
  /** Report the current stranger: ends the chat and blocks the pair from matching again. */
  "chat:report": (payload: { reason: ReportReason }, ack?: Ack) => void;
  "chat:leave": () => void;
  /** Invite the stranger to a mini game. */
  "game:invite": (payload: { kind: GameKind }, ack?: Ack) => void;
  /** Accept or decline their invite. */
  "game:answer": (payload: { accept: boolean }) => void;
  /** Would you rather: 0 or 1. Tic-tac-toe: a cell 0-8. */
  "game:play": (payload: { move: number }, ack?: Ack) => void;
  /** Next question / rematch. */
  "game:again": () => void;
  /** Close the game, or cancel your invite. */
  "game:quit": () => void;
}

export interface SocketData {
  nickname: string;
}
