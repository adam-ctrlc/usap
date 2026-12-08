import { randomUUID } from "node:crypto";
import type { GameKind, GameView } from "../../types.js";
import { WOULD_YOU_RATHER } from "./questions.js";

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
] as const;

type Side = 0 | 1;

interface Game {
  id: string;
  kind: GameKind;
  status: "invited" | "playing" | "over";
  /** [inviter, invited] user (or bot) ids. */
  players: [string, string];
  round: number;
  // would you rather
  question: number;
  asked: number[];
  picks: [0 | 1 | undefined, 0 | 1 | undefined];
  agreed: number;
  // tic-tac-toe
  board: (Side | null)[];
  /** Who plays X this round (X moves first). Alternates every rematch. */
  starter: Side;
  turn: Side;
  winner: Side | "draw" | null;
  line?: number[];
  tally: [number, number, number];
}

const pickQuestion = (asked: number[]) => {
  const fresh = WOULD_YOU_RATHER.map((_, i) => i).filter((i) => !asked.includes(i));
  const pool = fresh.length ? fresh : WOULD_YOU_RATHER.map((_, i) => i);
  return pool[Math.floor(Math.random() * pool.length)]!;
};

function outcome(board: (Side | null)[]): { winner: Side | "draw" | null; line?: number[] } {
  for (const line of LINES) {
    const [a, b, c] = line;
    const v = board[a];
    if (v !== null && v !== undefined && v === board[b] && v === board[c]) return { winner: v, line: [...line] };
  }
  return { winner: board.every((c) => c !== null) ? "draw" : null };
}

/** One game per chat room. All rules live here, so clients can't cheat. */
export class Games {
  private readonly byRoom = new Map<string, Game>();

  get(roomId: string) {
    return this.byRoom.get(roomId);
  }

  clear(roomId: string) {
    this.byRoom.delete(roomId);
  }

  invite(roomId: string, from: string, to: string, kind: GameKind): Game | string {
    const current = this.byRoom.get(roomId);
    if (current) {
      // They invited you to the same game: just start it.
      if (current.status === "invited" && current.players[1] === from && current.kind === kind) return this.answer(roomId, from, true)!;
      return "Finish or close the current game first";
    }
    const game: Game = {
      id: randomUUID(), kind, status: "invited", players: [from, to], round: 0,
      question: 0, asked: [], picks: [undefined, undefined], agreed: 0,
      board: Array(9).fill(null), starter: 0, turn: 0, winner: null, tally: [0, 0, 0],
    };
    this.byRoom.set(roomId, game);
    return game;
  }

  /** The invited person says yes or no. Returns the game (or undefined once removed). */
  answer(roomId: string, userId: string, accept: boolean): Game | undefined {
    const game = this.byRoom.get(roomId);
    if (!game || game.status !== "invited" || game.players[1] !== userId) return game;
    if (!accept) {
      this.byRoom.delete(roomId);
      return undefined;
    }
    this.startRound(game);
    return game;
  }

  private startRound(game: Game) {
    game.status = "playing";
    game.round++;
    if (game.kind === "would-you-rather") {
      game.question = pickQuestion(game.asked);
      game.asked = [...game.asked, game.question].slice(-WOULD_YOU_RATHER.length + 1);
      game.picks = [undefined, undefined];
    } else {
      game.board = Array(9).fill(null);
      game.starter = game.round === 1 ? 0 : ((1 - game.starter) as Side);
      game.turn = game.starter;
      game.winner = null;
      game.line = undefined;
    }
  }

  /** A pick (0/1) or a cell (0-8). Returns an error message, or null if it worked. */
  play(roomId: string, userId: string, move: number): string | null {
    const game = this.byRoom.get(roomId);
    const side = game ? (game.players.indexOf(userId) as Side | -1) : -1;
    if (!game || side === -1 || game.status !== "playing") return "No game to play right now";
    if (game.kind === "would-you-rather") {
      if (move !== 0 && move !== 1) return "Pick one of the two";
      if (game.picks[side] !== undefined) return "You already picked";
      game.picks[side] = move;
      if (game.picks[0] !== undefined && game.picks[1] !== undefined) {
        if (game.picks[0] === game.picks[1]) game.agreed++;
        game.status = "over";
      }
      return null;
    }
    if (game.turn !== side) return "Wait for your turn";
    if (!Number.isInteger(move) || move < 0 || move > 8 || game.board[move] !== null) return "Pick an empty square";
    game.board[move] = side;
    const { winner, line } = outcome(game.board);
    if (winner !== null) {
      game.status = "over";
      game.winner = winner;
      game.line = line;
      game.tally[winner === "draw" ? 2 : winner]++;
    } else {
      game.turn = (1 - side) as Side;
    }
    return null;
  }

  /** Next question / rematch, once the round is over. */
  again(roomId: string, userId: string): boolean {
    const game = this.byRoom.get(roomId);
    if (!game || game.status !== "over" || !game.players.includes(userId)) return false;
    this.startRound(game);
    return true;
  }

  /** Close the game (or cancel/decline an invite). */
  quit(roomId: string, userId: string): boolean {
    const game = this.byRoom.get(roomId);
    if (!game || !game.players.includes(userId)) return false;
    this.byRoom.delete(roomId);
    return true;
  }

  /** What `userId` gets to see: their opponent's pick stays hidden until they've both picked. */
  viewFor(game: Game, userId: string): GameView {
    const me = game.players.indexOf(userId) as Side;
    const them = (1 - me) as Side;
    const view: GameView = { id: game.id, kind: game.kind, status: game.status, invitedByMe: me === 0, round: game.round };
    if (game.status === "invited") return view;
    if (game.kind === "would-you-rather") {
      const [a, b] = WOULD_YOU_RATHER[game.question]!;
      const theirs = game.picks[them];
      return {
        ...view,
        question: { a, b },
        myPick: game.picks[me],
        theirPick: theirs === undefined ? undefined : game.status === "over" ? theirs : "hidden",
        agreed: game.agreed,
        rounds: game.round - (game.status === "over" ? 0 : 1),
      };
    }
    return {
      ...view,
      board: game.board.map((c) => (c === null ? null : c === me ? "me" : "them")),
      mySymbol: game.starter === me ? "X" : "O",
      myTurn: game.status === "playing" && game.turn === me,
      result: game.winner === null ? undefined : game.winner === "draw" ? "draw" : game.winner === me ? "won" : "lost",
      line: game.line,
      score: { me: game.tally[me], them: game.tally[them], draws: game.tally[2] },
    };
  }

  /** For the dev mock stranger: a sensible move (win, block, centre, corner, anything). */
  static botMove(game: Game, botId: string): number | null {
    const side = game.players.indexOf(botId) as Side;
    if (game.kind === "would-you-rather") return Math.random() < 0.5 ? 0 : 1;
    if (game.turn !== side) return null;
    const empty = game.board.flatMap((c, i) => (c === null ? [i] : []));
    const finishing = (who: Side) =>
      empty.find((i) => {
        const next = [...game.board];
        next[i] = who;
        return outcome(next).winner === who;
      });
    const win = finishing(side);
    if (win !== undefined) return win;
    const block = finishing((1 - side) as Side);
    if (block !== undefined && Math.random() < 0.85) return block;
    if (empty.includes(4) && Math.random() < 0.6) return 4;
    return empty[Math.floor(Math.random() * empty.length)] ?? null;
  }
}

export type { Game };
